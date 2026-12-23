# Security

Untrusted code always. Test sandbox without allow-same-origin, CSP, navigation, forms, popups, workers, network, storage, parent DOM, credential access, message spoofing, resource exhaustion and multiple instances. Opaque origin alone is insufficient; iframe CPU quotas are not reliable. Separate origin may be necessary if threat model cannot be met. Never expose authenticated WP APIs. Test hostile fixtures before enabling public execution. ZIP import needs traversal, size and decompression limits; remote imports deferred (SSRF).
