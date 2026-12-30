#!/bin/bash
# Prepares a fresh Ubuntu 24.04 server for Prolet; run as root. Safe to run again.
set -euo pipefail; export DEBIAN_FRONTEND=noninteractive
A="apt-get -qq -o DPkg::Lock::Timeout=120"
$A update; $A install -y curl gnupg git ufw fail2ban zstd brotli >/dev/null
curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource.gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/nodesource.gpg
echo "deb [signed-by=/usr/share/keyrings/nodesource.gpg] https://deb.nodesource.com/node_24.x nodistro main" > /etc/apt/sources.list.d/nodesource.list
chmod a+r /usr/share/keyrings/*.gpg; $A update; $A install -y caddy nodejs >/dev/null
[ -f /swapfile ] || { fallocate -l 2G /swapfile; chmod 600 /swapfile; mkswap /swapfile >/dev/null; swapon /swapfile; echo '/swapfile none swap sw 0 0' >> /etc/fstab; }
printf 'net.core.default_qdisc=fq\nnet.ipv4.tcp_congestion_control=bbr\nnet.core.somaxconn=4096\nnet.core.rmem_max=7500000\nnet.core.wmem_max=7500000\nvm.swappiness=10\nnet.ipv4.tcp_max_syn_backlog=8192\nnet.ipv4.tcp_notsent_lowat=131072\nnet.ipv4.tcp_slow_start_after_idle=0\nnet.ipv4.ip_local_port_range=10240 65535\nnet.ipv4.tcp_fin_timeout=20\n' > /etc/sysctl.d/90-prolet.conf; sysctl -q --system
ufw allow 22/tcp >/dev/null; ufw allow 80/tcp >/dev/null; ufw allow 443 >/dev/null; ufw --force enable
systemctl enable -q --now fail2ban
id prolet >/dev/null 2>&1 || useradd --system --create-home --home-dir /srv/prolet --shell /usr/sbin/nologin prolet
chmod 755 /srv/prolet
# The files next to this script
cd "$(dirname "$0")"
install -d -o prolet -g prolet /srv/prolet/{app,web,web/assets}; install -d /srv/prolet/bin
install -m 755 update.sh /srv/prolet/bin/; install -m 644 hook.mjs /srv/prolet/bin/; install -m 644 *.service *.timer *.path /etc/systemd/system/; install -m 644 Caddyfile /etc/caddy/Caddyfile
# The secret GitHub signs its calls with; made once
[ -f /etc/prolet-hook.env ] || (umask 077; echo "HOOK_SECRET=$(openssl rand -hex 32)" > /etc/prolet-hook.env)
# The web server comes back by itself too
install -d /etc/systemd/system/caddy.service.d; printf '[Unit]\nStartLimitIntervalSec=0\n[Service]\nRestart=always\nRestartSec=1\n' > /etc/systemd/system/caddy.service.d/prolet.conf
systemctl daemon-reload; caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile 2>&1 | tail -1
systemctl enable -q --now prolet-hook.service prolet-hook.path prolet-restart.path prolet-update.timer; systemctl restart prolet-hook.service prolet-update.timer; systemctl reload-or-restart caddy
node -v; caddy version; ufw status | head -8; sysctl net.ipv4.tcp_congestion_control
