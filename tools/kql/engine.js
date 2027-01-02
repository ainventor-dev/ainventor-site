(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.IRKQL = factory();
})(globalThis, function () {
  'use strict';

  class QueryError extends Error {
    constructor(message, position) {
      super(message);
      this.position = position;
    }
  }

  const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const fail = (token, message) => { throw new QueryError(message, token.position); };
  const unique = values => [...new Set(values)];
  const signature = value => JSON.stringify(value);
  const duration = { ms: 1, s: 1000, m: 60000, min: 60000, h: 3600000, d: 86400000, w: 604800000 };
  const membership = ['in', '!in', 'in~', '!in~'];
  const parseTypes = { string: null, int: [-2147483648, 2147483647],
    long: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER] };
  const precedence = {
    or: 1, and: 2, '==': 3, '!=': 3, '=~': 3, '!~': 3, '<': 3, '>': 3, '<=': 3, '>=': 3,
    has: 3, '!has': 3, contains: 3, contains_cs: 3, startswith: 3, endswith: 3, in: 3, '!in': 3, 'in~': 3, '!in~': 3,
    has_any: 3, matches: 3, between: 3, '+': 4, '-': 4, '*': 5, '/': 5, '%': 5
  };

  function tokenize(source) {
    const tokens = [];
    const pattern = /\s+|\/\/[^\n]*|\bdatetime\s*\([^()]*\)|!?in~|\b(?:project-away|!(?:has|in))\b|!(?:has|in)\b|@"[^"]*"|@'[^']*'|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\d+(?:\.\d+)?(?:min|ms|[smhdw])?\b|\$?(?:[a-z_]\w*)(?:\.[a-z_]\w*)?|==|!=|=~|!~|<=|>=|\.\.|[|;():,=<>+*/%\-\[\]]/iy;
    let position = 0;
    while (position < source.length) {
      pattern.lastIndex = position;
      const match = pattern.exec(source);
      if (!match) fail({ position }, 'Unexpected character. Check punctuation and closing quotes.');
      const raw = match[0];
      if (!/^\s|^\/\//.test(raw)) tokens.push({ raw, word: raw.toLowerCase(), position });
      position = pattern.lastIndex;
    }
    tokens.push({ raw: '', word: '', position });
    return tokens;
  }

  class Parser {
    constructor(source) {
      this.tokens = tokenize(source);
      this.index = 0;
    }

    peek(offset = 0) { return this.tokens[this.index + offset]; }
    at(word) { return this.peek().word === word; }

    accept(word) {
      if (!this.at(word)) return false;
      this.index++;
      return true;
    }

    expect(word) {
      if (!this.accept(word)) fail(this.peek(), `Expected “${word}” here.`);
    }

    identifier() {
      const token = this.peek();
      if (!/^\$?[a-z_]\w*(?:\.[a-z_]\w*)?$/i.test(token.raw)) {
        fail(token, 'Expected a table, column or variable name here.');
      }
      this.index++;
      return token;
    }

    list(read) {
      const items = [read()];
      while (this.accept(',')) items.push(read());
      return items;
    }

    quoted() {
      const raw = this.tokens[this.index++].raw;
      if (raw[0] === '@') return raw.slice(2, -1);
      const escapes = { n: '\n', r: '\r', t: '\t', '\\': '\\', '"': '"', "'": "'" };
      return raw.slice(1, -1).replace(/\\(.)/g, (match, char) => escapes[char] ?? match);
    }

    parsePattern() {
      const parts = [];
      while (!['', '|', ')', ';'].includes(this.peek().word)) {
        const token = this.peek();
        const previous = parts.at(-1);
        if (/^@?["']/.test(token.raw)) {
          const literal = this.quoted();
          if (literal) parts.push({ literal });
          continue;
        }
        if (previous?.name || previous?.skip) fail(token, 'Separate parse captures and wildcards with a string delimiter.');
        if (this.accept('*')) {
          parts.push({ skip: true });
          continue;
        }
        const name = this.identifier().raw;
        const type = this.accept(':') ? this.identifier().word : 'string';
        if (!own(parseTypes, type)) fail(token, 'Use string, int or long for a parse capture.');
        parts.push({ token, name, type });
      }
      if (!parts.some(part => part.name)) fail(this.peek(), 'Specify at least one parse capture.');
      return parts;
    }

    expression(minimum = 1) {
      const token = this.peek();
      const raw = token.raw;
      let left;
      if (this.accept('(')) {
        left = this.expression();
        this.expect(')');
      } else if (this.accept('not') || this.accept('-')) {
        left = { token, unary: this.expression(token.word === 'not' ? 3 : 6) };
      } else if (/^@?["']/.test(raw)) {
        left = { token, value: this.quoted() };
      } else if (/^\d/.test(raw)) {
        this.index++;
        const unit = raw.match(/[a-z]+$/i);
        left = { token, value: unit ? parseFloat(raw) * duration[unit[0].toLowerCase()] : Number(raw) };
      } else if (/^datetime\s*\(/i.test(raw)) {
        this.index++;
        const time = Date.parse(raw.slice(raw.indexOf('(') + 1, -1).trim().replace(/^['"]|['"]$/g, ''));
        if (!Number.isFinite(time)) fail(token, 'Use an ISO datetime such as datetime(2026-12-11T12:00:00Z).');
        left = { token, value: new Date(time).toISOString() };
      } else if (['true', 'false', 'null'].includes(token.word)) {
        this.index++;
        left = { token, value: token.word === 'null' ? null : token.word === 'true' };
      } else if (this.accept('*')) {
        left = { token, wildcard: true };
      } else {
        this.identifier();
        if (token.word === 'toscalar' && this.accept('(')) {
          const query = this.query();
          this.expect(')');
          left = { token, scalarQuery: query };
        } else if (this.accept('(')) {
          const args = this.at(')') ? [] : this.list(() => this.expression());
          this.expect(')');
          left = { token, args };
        } else left = { token, name: raw };
      }

      while (own(precedence, this.peek().word) && precedence[this.peek().word] >= minimum) {
        const operator = this.tokens[this.index++];
        const word = operator.word;
        let args;
        if (membership.includes(word) || ['has_any', 'between'].includes(word)) {
          this.expect('(');
          if (word === 'between') {
            const start = this.expression();
            this.expect('..');
            args = [start, this.expression()];
          } else args = word.endsWith('~') && this.at(')') ? [] : this.list(() => this.expression());
          this.expect(')');
        } else {
          if (word === 'matches') this.expect('regex');
          args = [this.expression(precedence[word] + 1)];
        }
        left = { token: operator, left, right: args };
      }
      return left;
    }

    named() {
      const alias = this.peek(1)?.word === '=' ? this.identifier().raw : null;
      if (alias) this.expect('=');
      const expression = this.expression();
      return { alias, expression };
    }

    order(defaultDirection = -1) {
      const expression = this.expression();
      const direction = this.accept('asc') ? 1 : this.accept('desc') ? -1 : defaultDirection;
      return { expression, direction };
    }

    query() {
      let source;
      if (this.accept('union')) source = { union: this.list(() => this.source()) };
      else source = this.source();
      const steps = [];
      while (this.accept('|')) steps.push(this.step());
      return { source, steps };
    }

    source() {
      if (this.accept('datatable')) {
        this.expect('(');
        const columns = this.list(() => {
          const name = this.identifier().raw;
          this.expect(':');
          this.identifier();
          return name;
        });
        this.expect(')');
        this.expect('[');
        const values = this.at(']') ? [] : this.list(() => this.expression());
        const close = this.peek();
        this.expect(']');
        if (values.length % columns.length) fail(close, 'A datatable needs a value for every column in every row.');
        return { datatable: { columns, values } };
      }
      if (!this.accept('(')) return this.identifier();
      const query = this.query();
      this.expect(')');
      return { query };
    }

    step() {
      const token = this.at('project-away') ? this.tokens[this.index++] : this.identifier();
      const step = { token };
      switch (token.word) {
        case 'where': step.expression = this.expression(); break;
        case 'parse':
          if (this.accept('kind')) {
            this.expect('=');
            this.expect('simple');
          }
          step.expression = this.expression();
          this.expect('with');
          step.pattern = this.parsePattern();
          break;
        case 'project': case 'extend': case 'distinct':
          step.items = this.list(() => this.named()); break;
        case 'project-away':
          step.items = this.list(() => this.identifier().raw); break;
        case 'summarize':
          step.items = this.at('by') ? [] : this.list(() => this.named());
          step.by = this.accept('by') ? this.list(() => this.named()) : [];
          break;
        case 'order': case 'sort':
          this.expect('by');
          step.items = this.list(() => this.order());
          break;
        case 'take': case 'limit': case 'top':
          step.expression = this.expression();
          if (token.word === 'top') {
            this.expect('by');
            step.items = [this.order()];
          }
          break;
        case 'join':
          this.expect('kind');
          this.expect('=');
          step.kind = this.identifier().word;
          if (!['inner', 'leftouter'].includes(step.kind)) fail(token, 'Use join kind=inner or kind=leftouter.');
          this.expect('(');
          step.query = this.query();
          this.expect(')');
          this.expect('on');
          step.keys = this.list(() => {
            const left = this.identifier();
            if (!this.accept('==')) return [left.raw, left.raw];
            const right = this.identifier();
            if (!/^\$left\./i.test(left.raw) || !/^\$right\./i.test(right.raw)) {
              fail(left, 'Write join keys as Column or $left.Column == $right.Column.');
            }
            return [left.raw.slice(6), right.raw.slice(7)];
          });
          break;
        case 'union': step.items = this.list(() => this.source()); break;
        case 'count': break;
        default: fail(token, `“${token.raw}” is outside this lab’s KQL subset.`);
      }
      return step;
    }
  }

  const string = value => String(value ?? '');
  const lower = value => string(value).toLowerCase();
  const has = (value, term) => {
    const needle = string(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return Boolean(needle) &&
      new RegExp(`(?<![\\p{L}\\p{N}])${needle}(?![\\p{L}\\p{N}])`, 'iu').test(string(value));
  };
  const datetime = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT.*Z$/i.test(value)
    ? Date.parse(value) : NaN;
  const compare = (a, b) => {
    const timeA = datetime(a);
    const timeB = datetime(b);
    if (Number.isFinite(timeA) && Number.isFinite(timeB)) return Math.sign(timeA - timeB);
    if (a === b) return 0;
    if (a == null) return -1;
    if (b == null) return 1;
    return a < b ? -1 : a > b ? 1 : 0;
  };
  const equal = (a, b) => a === b || (Number.isFinite(datetime(a)) && datetime(a) === datetime(b));

  function formatDatetime(value, format) {
    const time = datetime(value);
    if (!Number.isFinite(time)) return '';
    const date = new Date(time);
    const hour = date.getUTCHours();
    const year = date.getUTCFullYear();
    const fields = { y: year % 100, M: date.getUTCMonth() + 1, d: date.getUTCDate(),
      H: hour, h: hour % 12 || 12, m: date.getUTCMinutes(), s: date.getUTCSeconds() };
    const fraction = (value.match(/\.(\d+)Z$/i)?.[1] ?? '').padEnd(7, '0');
    return string(format).replace(/\.?F{1,7}|f{1,7}|yyyy|yy?|MM?|dd?|HH?|hh?|mm?|ss?|tt/g, token => {
      if (token === 'yyyy') return String(year).padStart(4, '0');
      if (token === 'tt') return hour < 12 ? 'AM' : 'PM';
      if (token[0] === 'f') return fraction.slice(0, token.length);
      if (token.endsWith('F')) {
        const dot = token.startsWith('.') ? '.' : '';
        const digits = fraction.slice(0, token.length - dot.length).replace(/0+$/, '');
        return digits ? dot + digits : '';
      }
      return String(fields[token[0]]).padStart(token.length, '0');
    });
  }

  function sortArray(values, nullsLast) {
    if (!Array.isArray(values)) return null;
    const rank = value => typeof value === 'number' || Number.isFinite(datetime(value)) ? 0
      : typeof value === 'string' ? 1 : 2;
    return [...values].sort((a, b) => {
      if (a == null || b == null) return compare(a, b) * (nullsLast ? -1 : 1);
      const category = rank(a) - rank(b);
      if (category) return category;
      if (rank(a) !== 0) return compare(a, b);
      return compare(typeof a === 'number' ? a : datetime(a), typeof b === 'number' ? b : datetime(b));
    });
  }

  const binary = {
    '==': equal,
    '!=': (a, b) => !equal(a, b),
    '=~': (a, b) => lower(a) === lower(b),
    '!~': (a, b) => lower(a) !== lower(b),
    '<': (a, b) => a != null && b != null && compare(a, b) < 0,
    '>': (a, b) => a != null && b != null && compare(a, b) > 0,
    '<=': (a, b) => a != null && b != null && compare(a, b) <= 0,
    '>=': (a, b) => a != null && b != null && compare(a, b) >= 0,
    has, '!has': (a, b) => !has(a, b),
    contains_cs: (a, b) => string(a).includes(string(b)),
    contains: (a, b) => lower(a).includes(lower(b)),
    startswith: (a, b) => lower(a).startsWith(lower(b)),
    endswith: (a, b) => lower(a).endsWith(lower(b)),
    in: (a, ...b) => b.flat().some(value => equal(a, value)),
    'in~': (a, ...b) => b.flat().some(value => lower(a) === lower(value)),
    '!in~': (a, ...b) => !b.flat().some(value => lower(a) === lower(value)),
    '!in': (a, ...b) => !b.flat().some(value => equal(a, value)),
    has_any: (a, ...b) => b.flat().some(term => has(a, term)),
    between: (a, b, c) => a != null && b != null && c != null && compare(a, b) >= 0 && compare(a, c) <= 0,
    '*': (a, b) => a * b,
    '/': (a, b) => a / b, '%': (a, b) => a % b
  };
  // Timespans share the numeric millisecond representation used by ago() and bin().
  function arithmetic(token, a, b) {
    if (a == null || b == null) return null;
    const subtract = token.word === '-';
    if (Number.isFinite(a) && Number.isFinite(b)) return subtract ? a - b : a + b;
    const start = datetime(a);
    if (Number.isFinite(start)) {
      if (subtract && Number.isFinite(datetime(b))) return start - datetime(b);
      if (Number.isFinite(b)) {
        const result = new Date(subtract ? start - b : start + b);
        if (Number.isFinite(result.getTime())) return result.toISOString();
        fail(token, 'The resulting datetime is outside the supported range.');
      }
    }
    fail(token, 'Use two numbers, subtract two ISO datetimes, or shift a datetime by a timespan such as 30m.');
  }

  const periods = { second: duration.s, minute: duration.m, hour: duration.h };
  const scalar = {
    datetime_diff: [3, 3, (context, period, a, b) => {
      const unit = lower(period);
      if (!own(periods, unit)) fail(context.token, 'Use second, minute or hour for datetime_diff().');
      if (a == null || b == null) return null;
      const first = datetime(a), second = datetime(b);
      if (!Number.isFinite(first) || !Number.isFinite(second))
        fail(context.token, 'Use two ISO datetimes in datetime_diff().');
      // Count UTC period boundaries, including across partial periods.
      return Math.floor(first / periods[unit]) - Math.floor(second / periods[unit]);
    }],
    now: [0, 0, context => new Date(Date.parse(context.now)).toISOString()],
    ago: [1, 1, (context, size) => new Date(Date.parse(context.now) - size).toISOString()],
    tolower: [1, 1, (_, value) => lower(value)],
    strcat: [1, Infinity, (_, ...values) => values.map(string).join('')],
    format_datetime: [2, 2, (_, value, format) => formatDatetime(value, format)],
    array_sort_asc: [1, 2, (_, values, nullsLast = true) => sortArray(values, nullsLast)],
    strcat_array: [2, 2, (_, values, delimiter) => Array.isArray(values)
      ? values.map(value => value !== null && typeof value === 'object' ? signature(value) : string(value))
        .join(string(delimiter))
      : ''],
    isnotempty: [1, 1, (_, value) => value != null && value !== ''],
    isempty: [1, 1, (_, value) => value == null || value === ''],
    bin: [2, 2, (context, value, size) => {
      if (value == null || size == null) return null;
      if (!Number.isFinite(size)) fail(context.token, 'Use a numeric bin size or a timespan such as 1h.');
      if (size <= 0) return null;
      const number = typeof value === 'number' ? value : datetime(value);
      if (!Number.isFinite(number)) fail(context.token, 'Use a number or ISO datetime in bin().');
      const rounded = Math.floor(number / size) * size;
      return typeof value === 'number' ? rounded : new Date(rounded).toISOString();
    }]
  };

  function compile(expression, columns, context) {
    const { token, name, args, left, right, unary } = expression;
    if (own(expression, 'value')) return () => expression.value;
    if (expression.scalarQuery) {
      let cached;
      return () => {
        if (!cached) {
          const { columns: names, rows } = execute(expression.scalarQuery, context);
          cached = { value: rows[0]?.[names[0]] ?? null };
        }
        return cached.value;
      };
    }
    if (name) {
      if (columns.includes(name)) return row => row[name] ?? null;
      if (context.variables.has(name) && !context.variables.get(name)?.columns) {
        return () => context.variables.get(name);
      }
      fail(token, `Unknown column or scalar “${name}”. Check the glossary and earlier pipeline steps.`);
    }
    if (unary) {
      const evaluate = compile(unary, columns, context);
      return token.word === 'not' ? row => !evaluate(row) : row => -evaluate(row);
    }
    if (left) {
      const lhs = compile(left, columns, context);
      const rhs = right.map(arg => {
        const binding = context.variables.get(arg.name);
        if (membership.includes(token.word) && !columns.includes(arg.name) && binding?.columns) {
          const values = binding.rows.map(row => row[binding.columns[0]]);
          return () => values;
        }
        return compile(arg, columns, context);
      });
      if (token.word === '+' || token.word === '-') return row => arithmetic(token, lhs(row), rhs[0](row));
      if (token.word === 'and') return row => Boolean(lhs(row) && rhs[0](row));
      if (token.word === 'or') return row => Boolean(lhs(row) || rhs[0](row));
      if (token.word === 'matches') {
        const makeRegex = pattern => {
          try { return new RegExp(string(pattern)); }
          catch { fail(token, 'Invalid regular expression. Check its brackets and escapes.'); }
        };
        const regex = own(right[0], 'value') ? makeRegex(right[0].value) : null;
        return row => (regex ?? makeRegex(rhs[0](row))).test(string(lhs(row)));
      }
      return row => binary[token.word](lhs(row), ...rhs.map(evaluate => evaluate(row)));
    }
    if (!args || !own(scalar, token.word)) fail(token, `“${token.raw}” is not a supported scalar expression here.`);
    const [min, max, apply] = scalar[token.word];
    if (args.length < min || args.length > max) fail(token, `Check the number of arguments to ${token.raw}().`);
    const values = args.map(arg => compile(arg, columns, context));
    const call = { now: context.now, token };
    return row => {
      try { return apply(call, ...values.map(evaluate => evaluate(row))); }
      catch (error) {
        if (error instanceof QueryError) throw error;
        fail(token, `Check the argument values passed to ${token.raw}().`);
      }
    };
  }

  const rowOf = (columns, values) => Object.fromEntries(columns.map((name, index) => [name, values[index] ?? null]));
  const deduplicate = values => [...new Map(values.map(value => [signature(value), value])).values()];
  const inferred = (expression, fallback) => expression.name ||
    (expression.token.word === 'bin' && expression.args?.[0]?.name) || fallback;

  function projections(items, columns, context) {
    return items.flatMap(({ alias, expression }, index) => {
      if (expression.wildcard && !alias) return columns.map(name => [name, row => row[name]]);
      return [[alias ?? inferred(expression, `Column${index + 1}`), compile(expression, columns, context)]];
    });
  }

  function aggregate({ alias, expression }, columns, context) {
    const { token, args } = expression;
    const op = token.word;
    if (!args || !['count', 'dcount', 'make_set', 'min', 'max', 'arg_max'].includes(op)) {
      fail(token, 'Use count(), dcount(), make_set(), min(), max() or arg_max() in summarize.');
    }
    const valid = op === 'count' ? args.length === 0
      : op === 'arg_max' ? args.length >= 2
      : op === 'make_set' ? args.length >= 1 && args.length <= 2 : args.length === 1;
    if (!valid) fail(token, `Check the arguments to ${op}() in summarize.`);
    if (op === 'count') return { columns: [alias ?? 'count_'], values: rows => [rows.length] };
    const first = compile(args[0], columns, context);
    if (op === 'arg_max') {
      const fields = projections(args.slice(1).map(item => ({ expression: item })), columns, context)
        .filter(([name]) => name !== args[0].name);
      const names = [alias ?? inferred(args[0], 'arg_max'), ...fields.map(([name]) => name)];
      return { columns: names, values: rows => {
        let best = null;
        let maximum = null;
        for (const row of rows) {
          const value = first(row);
          if (!best || compare(value, maximum) > 0) {
            best = row;
            maximum = value;
          }
        }
        return [maximum, ...fields.map(([, evaluate]) => best ? evaluate(best) : null)];
      } };
    }
    const name = alias ?? `${op}_${args[0].name ?? ''}`;
    const cap = args[1] ? compile(args[1], [], context)({}) : Infinity;
    if (cap !== Infinity && (!Number.isInteger(cap) || cap <= 0)) fail(token, 'Use a positive integer for the set limit.');
    return { columns: [name], values: rows => {
      const values = rows.map(first).filter(value => value != null);
      if (op === 'dcount') return [deduplicate(values).length];
      if (op === 'make_set') return [deduplicate(values).slice(0, cap)];
      return [values.reduce((best, value) => best == null ||
        compare(value, best) * (op === 'min' ? -1 : 1) > 0 ? value : best, null)];
    } };
  }

  function summarize(step, data, context) {
    const groups = new Map();
    const keys = projections(step.by, data.columns, context);
    const aggregates = step.items.map(item => aggregate(item, data.columns, context));
    const columns = unique([...keys.map(([name]) => name), ...aggregates.flatMap(item => item.columns)]);
    if (!keys.length) groups.set('[]', { values: [], rows: [] });
    for (const row of data.rows) {
      const values = keys.map(([, evaluate]) => evaluate(row));
      const key = signature(values);
      if (!groups.has(key)) groups.set(key, { values, rows: [] });
      groups.get(key).rows.push(row);
    }
    const rows = [...groups.values()].map(group => {
      const entries = keys.map(([name], index) => [name, group.values[index]]);
      for (const item of aggregates) {
        const values = item.values(group.rows);
        item.columns.forEach((name, index) => entries.push([name, values[index]]));
      }
      return Object.fromEntries(entries);
    });
    return { columns, rows };
  }

  function join(step, left, right) {
    for (const [a, b] of step.keys) {
      if (!left.columns.includes(a) || !right.columns.includes(b)) {
        fail(step.token, `Join key missing. Check “${a}” on the left and “${b}” on the right.`);
      }
    }
    const columns = [...left.columns];
    const rightNames = right.columns.map(name => {
      let output = name;
      let suffix = 1;
      while (columns.includes(output) || (output !== name && right.columns.includes(output))) output = name + suffix++;
      columns.push(output);
      return output;
    });
    const key = (row, side) => {
      const values = step.keys.map(pair => row[pair[side]]);
      return values.some(value => value == null) ? null : signature(values);
    };
    const lookup = new Map();
    for (const row of right.rows) {
      const id = key(row, 1);
      if (id === null) continue;
      if (!lookup.has(id)) lookup.set(id, []);
      lookup.get(id).push(row);
    }
    const rows = left.rows.flatMap(row => {
      const matches = lookup.get(key(row, 0)) ?? (step.kind === 'leftouter' ? [null] : []);
      return matches.map(match => ({
        ...row, ...rowOf(rightNames, right.columns.map(name => match?.[name]))
      }));
    });
    return { columns, rows };
  }

  function combine(inputs) {
    const columns = unique(inputs.flatMap(data => data.columns));
    return { columns, rows: inputs.flatMap(data => data.rows.map(row => rowOf(columns, columns.map(name => row[name])))) };
  }

  function parseRows(step, { columns, rows }, context) {
    const evaluate = compile(step.expression, columns, context);
    const captures = step.pattern.filter(part => part.name);
    const names = [...columns];
    for (const { name, token } of captures) {
      if (names.includes(name)) fail(token, `Parse column “${name}” already exists.`);
      names.push(name);
    }
    const empty = rowOf(captures.map(part => part.name), captures.map(part => part.type === 'string' ? '' : null));

    function extract(value) {
      let offset = 0;
      const fields = { ...empty };
      for (const [index, part] of step.pattern.entries()) {
        if (part.literal !== undefined) {
          if (!value.startsWith(part.literal, offset)) return empty;
          offset += part.literal.length;
          continue;
        }
        const delimiter = step.pattern[index + 1]?.literal;
        const end = delimiter === undefined ? value.length : value.indexOf(delimiter, offset);
        if (end < 0) return empty;
        if (part.name) {
          const raw = value.slice(offset, end);
          const limits = parseTypes[part.type];
          if (limits) {
            const number = Number(raw);
            if (!/^[+-]?\d+$/.test(raw.trim()) || number < limits[0] || number > limits[1]) return empty;
            fields[part.name] = number;
          } else fields[part.name] = raw;
        }
        offset = end;
      }
      return fields;
    }

    return { columns: names, rows: rows.map(row => ({ ...row, ...extract(string(evaluate(row))) })) };
  }

  function readSource(source, context) {
    if (source.query) return execute(source.query, context);
    if (source.datatable) {
      const { columns, values } = source.datatable;
      const evaluated = values.map(value => compile(value, [], context)({}));
      return { columns, rows: Array.from({ length: evaluated.length / columns.length },
        (_, index) => rowOf(columns, evaluated.slice(index * columns.length, (index + 1) * columns.length))) };
    }
    if (source.union) return combine(source.union.map(item => readSource(item, context)));
    const variable = context.variables.get(source.raw);
    if (variable?.columns) return variable;
    if (!own(context.tables, source.raw)) fail(source, `Unknown table “${source.raw}”. Check the table list and capitalization.`);
    const raw = context.tables[source.raw];
    const declared = context.schema[source.raw]?.columns?.map(field => field.name) ?? [];
    const columns = unique([...declared, ...raw.flatMap(Object.keys)]);
    return { columns, rows: raw.map(row => rowOf(columns, columns.map(name => own(row, name) ? row[name] : null))) };
  }

  function execute(query, context) {
    let data = readSource(query.source, context);
    for (const step of query.steps) {
      const { columns, rows } = data;
      const op = step.token.word;
      switch (op) {
        case 'parse': data = parseRows(step, data, context); break;
        case 'where': {
          const evaluate = compile(step.expression, columns, context);
          data = { columns, rows: rows.filter(evaluate) };
          break;
        }
        case 'project': case 'extend': case 'distinct': {
          const fields = projections(step.items, columns, context);
          const names = fields.map(([name]) => name);
          const output = rows.map(row => {
            const projected = rowOf(names, fields.map(([, evaluate]) => evaluate(row)));
            return op === 'extend' ? { ...row, ...projected } : projected;
          });
          data = { columns: unique(op === 'extend' ? [...columns, ...names] : names),
            rows: op === 'distinct' ? deduplicate(output) : output };
          break;
        }
        case 'project-away': {
          const names = columns.filter(name => !step.items.includes(name));
          data = { columns: names, rows: rows.map(row => rowOf(names, names.map(name => row[name]))) };
          break;
        }
        case 'summarize': data = summarize(step, data, context); break;
        case 'order': case 'sort': case 'top': case 'take': case 'limit': {
          let output = rows;
          if (step.items) {
            const keys = step.items.map(({ expression, direction }) =>
              [compile(expression, columns, context), direction]);
            output = rows.map(row => ({ row, keys: keys.map(([evaluate]) => evaluate(row)) }))
              .sort((a, b) => {
                for (const [index, [, direction]] of keys.entries()) {
                  const difference = compare(a.keys[index], b.keys[index]);
                  if (difference) return difference * direction;
                }
                return 0;
              }).map(item => item.row);
          }
          if (step.expression) {
            const limit = compile(step.expression, [], context)({});
            if (!Number.isSafeInteger(limit) || limit < 0) fail(step.token, 'Use a nonnegative whole number for the row limit.');
            output = output.slice(0, limit);
          }
          data = { columns, rows: output };
          break;
        }
        case 'join': data = join(step, data, execute(step.query, context)); break;
        case 'union': data = combine([data, ...step.items.map(item => readSource(item, context))]); break;
        case 'count': data = { columns: ['Count'], rows: [{ Count: rows.length }] }; break;
      }
    }
    return data;
  }

  function run(source, telemetry, schema = {}) {
    try {
      const parser = new Parser(source);
      const context = { tables: telemetry?.tables ?? {}, schema, variables: new Map(), now: null };
      const generated = Date.parse(telemetry?.generated);
      if (Number.isFinite(generated)) context.now = new Date(generated).toISOString();
      while (parser.accept('let')) {
        const name = parser.identifier();
        parser.expect('=');
        const start = parser.index;
        // The semicolon delimits scalar bindings and full tabular pipelines alike.
        let end = start;
        while (parser.tokens[end]?.word && parser.tokens[end].word !== ';') end++;
        const parts = parser.tokens.slice(start, end);
        const head = parts.find(part => part.word !== '(');
        const tabular = head && head.word !== 'toscalar' && (head.word === 'union' || head.word === 'datatable' || own(context.tables, head.raw) ||
          context.variables.get(head.raw)?.columns || parts.some(part => part.word === '|'));
        const value = tabular ? execute(parser.query(), context) : compile(parser.expression(), [], context)({});
        parser.expect(';');
        context.variables.set(name.raw, value);
      }
      const query = parser.query();
      parser.accept(';');
      if (!parser.at('')) fail(parser.peek(), 'Expected a pipe (|) or the end of the query here.');
      return { ...execute(query, context), error: null };
    } catch (error) {
      if (!(error instanceof QueryError)) throw error;
      return { columns: [], rows: [], error: { message: error.message, position: error.position } };
    }
  }

  return { run };
});
