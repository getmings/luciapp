# luci-app-iperf3

基于 OpenWrt/ImmortalWrt `iperf3` 包（`/usr/bin/iperf3`）的 LuCI 测速工具。

- LuCI：服务 → iperf3 测速（现代 JS 视图，无 Lua）：启用测速网页、设置网页端口、"打开测速网页" 按钮、服务端自启、WAN 防火墙放行
- 测速网页：独立 uhttpd 实例（端口可设，默认 5280）+ ucode CGI，页面内可
  - 客户端：连任意 iperf3 服务端；TCP/UDP、上传/下载(-R)/双向(--bidir)、时长、并发流 -P、带宽 -b、窗口 -w、MSS、拥塞算法、TOS、-O、-l、-4/-6、-B 等
  - 服务端：启动/停止 iperf3 -s，实时显示对端测速过程
  - 实时速率曲线、当前/平均/峰值/最低、区间明细(重传/CWND/抖动/丢包)、sender/receiver 汇总、原始输出

## 编译 (ImmortalWrt / OpenWrt 源码树)

    cp -r luci-app-iperf3 package/luci-app-iperf3
    make menuconfig        # LuCI -> Applications -> luci-app-iperf3
    make package/luci-app-iperf3/compile V=s

## 不编译，直接在路由器上试

    scp -r root/* root@192.168.1.1:/
    scp -r htdocs/* root@192.168.1.1:/www/
    ssh root@192.168.1.1 'opkg update; opkg install iperf3 ucode ucode-mod-fs uhttpd;
      chmod +x /etc/init.d/iperf3 /www-iperf3/cgi-bin/iperf3; /etc/init.d/iperf3 enable;
      rm -rf /tmp/luci-*; /etc/init.d/rpcd restart'

然后 LuCI → 服务 → iperf3 测速 → 勾选"启用测速网页" → 保存并应用 → 点"打开测速网页"。

## 两台路由器互测 (192.168.1.1 <-> 192.168.2.1，2.1 的 WAN 接在 1.1 的 LAN)

- 2.1 测 1.1：1.1 在网页"服务端"页启动服务端；2.1 客户端填 192.168.1.1。
- 1.1 测 2.1：2.1 的 WAN 默认拒绝入站，需在 2.1 的 LuCI 勾选"允许 WAN 访问服务端"，
  然后 1.1 客户端填 2.1 的 WAN 口 IP（1.1 给它分配的地址）。
- 网页端口默认带 root 密码的 HTTP 基本认证，请先给 root 设置密码。

## 说明

- 日志与状态在 /tmp/iperf3-web/，重启即清空。
- CGI 只接受带 `Content-Type: application/json`的 POST（防跨站请求）；参数全部白名单校验，iperf3 以 argv 数组启动，不经 shell 拼接。
- 本版未做 i18n（界面为中文），未在真机上跑过，建议先按上面"直接试"流程验证。
