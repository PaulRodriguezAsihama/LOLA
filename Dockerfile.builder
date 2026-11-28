FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl build-essential git pkg-config libssl-dev jq ca-certificates bzip2 \
    && rm -rf /var/lib/apt/lists/*

RUN curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && rm -rf /var/lib/apt/lists/*

RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --default-toolchain 1.75.0
ENV PATH="/root/.cargo/bin:${PATH}"

RUN sh -c "$(curl -sSfL https://release.solana.com/v1.18.17/install)"
ENV PATH="/root/.local/share/solana/install/active_release/bin:${PATH}"

# Install Solana platform tools (cargo-build-sbf, rustc for BPF)
RUN curl -sSfL -o /tmp/solana-release.tar.bz2 "https://github.com/solana-labs/solana/releases/download/v1.18.17/solana-release-x86_64-unknown-linux-gnu.tar.bz2" \
    && mkdir -p /root/.local/share/solana \
    && tar -xjf /tmp/solana-release.tar.bz2 -C /root/.local/share/solana \
    && rm /tmp/solana-release.tar.bz2
ENV PATH="/root/.local/share/solana/solana-release/bin:${PATH}"

WORKDIR /app
