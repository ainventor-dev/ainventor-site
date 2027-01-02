# AI Egress Security Audit: SSRF Triage Report (2026-12-31)

**Audit Scope:** Systematic security triage of 14 high-traffic AI frameworks, LLM application wrappers, and Model Context Protocol (MCP) servers.
**Focus:** Server-Side Request Forgery (SSRF) and egress boundary controls in AI-driven "fetch" and "browse" capabilities.

### Executive Summary

*   **Systematic Triage:** Analyzed 14 target repositories, including frontier frameworks (LangChain, LlamaIndex) and emerging MCP servers, to evaluate the robustness of their URL validation logic.
*   **Hardening Trends:** Identified a clear industry shift toward "resolve-and-pin" architectures, where DNS resolution is performed and verified before the connection is pinned to a specific public IP to prevent DNS rebinding.
*   **Infrastructure-Level Defense:** Observed the use of dedicated egress proxies (e.g., Squid) in frameworks like `dify`, utilizing `to_private_networks` denial rules to shift security from the application layer to the network layer.
*   **The "Naive" Gap:** Identified a recurring pattern in smaller MCP implementations (e.g., `fetcher-mcp`) that rely on hostname blocklists and IP-literal checks without performing active DNS resolution, leaving them vulnerable to hostname-based bypasses.
*   **Rigorous Implementations:** Confirmed high-maturity egress controls in `open-webui` and `modelcontextprotocol/servers`, both of which implement multi-stage `getaddrinfo` checks and request hooks on every redirect hop.
*   **Policy Divergence:** Found significant variance in vendor risk appetite; some frameworks (e.g., LlamaIndex) explicitly define SSRF via user-supplied URLs in loaders as "out of scope," treating it as an intended feature for self-hosted environments.
*   **Legacy Vulnerability Density:** Analysis of archived projects (e.g., `Flowise`) reveals a high historical density of SSRF and RCE vulnerabilities, highlighting the evolution of security standards in the AI agent space.
*   **DNS Rebinding Mitigation:** Verified that mature targets now specifically guard against IDNA and NAT64 bypasses, moving beyond simple regex-based URL filtering.
*   **Pattern Recognition:** The audit confirms that "PinningProxy" patterns have become the gold standard for mitigating the risk of AI agents accessing internal cloud metadata services (IMDS).
*   **Conclusion:** While frontier AI frameworks have largely hardened their egress boundaries by late 2026, the rapidly expanding ecosystem of niche MCP servers continues to introduce "naive" validation patterns that represent a viable attack surface.
