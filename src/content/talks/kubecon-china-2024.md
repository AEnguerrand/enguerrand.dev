---
author: ["Enguerrand Allamel"]
title: "KubeCon CloudNativeCon China 2024: Securing the Supply Chain: A Practical Guide to SLSA Compliance from Build to Runtime | 保障供应链安全：从构建到运行的SLSA合规实用指南"
displayTitle: "Securing the supply chain with SLSA"
seoTitle: "SLSA Supply Chain Security from Build to Runtime"
date: "2024-08-21"
event: "KubeCon + CloudNativeCon + Open Source Summit China 2024"
location: "Hong Kong"
language: ["English", "Chinese"]
sessionLanguages: ["English"]
notesLanguages: ["English"]
sessionType: "Conference talk"
summary: "An introduction to SLSA supply chain security, from build pipelines to Kubernetes policy enforcement."
tags:
  ["kubecon", "cloudnativecon", "security", "software supply chain security"]
resources:
  - label: "Talk Video (YouTube)"
    url: "https://www.youtube.com/watch?v=733HXxEnm0I"
  - label: "English Slides"
    language: "English"
    url: "https://raw.githubusercontent.com/warmchang/KubeCon-CloudNativeCon-OpenSourceSummit-AI_dev-China-2024/e38c35aee26553aa5ed60baa7bc256717415c8c4/2024-08-21/securing-the-supply-chain-a-practical-guide-to-slsa-compliance-from-build-to-runtime-dun-chi-daepai-chan-zha-slsamao-zhi-enguerrand-allamel-ledger-1.pdf"
  - label: "Chinese Slides"
    language: "Chinese"
    translation: "automatic"
    url: "https://raw.githubusercontent.com/warmchang/KubeCon-CloudNativeCon-OpenSourceSummit-AI_dev-China-2024/e38c35aee26553aa5ed60baa7bc256717415c8c4/2024-08-21/securing-the-supply-chain-a-practical-guide-to-slsa-compliance-from-build-to-runtime-dun-chi-daepai-chan-zha-slsamao-zhi-enguerrand-allamel-ledger.pdf"
---

## Talk overview

This beginner-friendly session introduces SLSA (Supply-chain Levels for Software Artifacts) and practical ways to secure software from build to runtime. It covers how cloud-native tools work together, with a focus on artifact signing and policy checks.

## Topics covered

- **Build security**: GitHub Actions for automated builds and CI/CD pipelines
- **Keyless signing**: Cosign for signing containers and other artifacts without managing long-lived signing keys
- **Policy enforcement**: Kyverno for Kubernetes security policies
- **Integrity and posture checks**: in-toto for supply chain integrity; Kubescape for Kubernetes security scanning
- **Key protection**: Hardware Security Modules (HSMs) for cryptographic key management

The recording and slides cover practical steps to apply SLSA in the Kubernetes ecosystem. Slides are available in English and Chinese.
