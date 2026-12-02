'use strict';
'require view';
'require form';
'require rpc';
'require poll';
'require uci';

var callServiceList = rpc.declare({
	object: 'service',
	method: 'list',
	params: [ 'name' ],
	expect: { '': {} }
});

function getStatus() {
	return L.resolveDefault(callServiceList('iperf3'), {}).then(function(res) {
		var inst = (res.iperf3 && res.iperf3.instances) || {};
		return {
			web: !!(inst.web && inst.web.running),
			server: !!(inst.server && inst.server.running)
		};
	});
}

function badge(text, ok) {
	return E('span', {
		'style': 'display:inline-block;padding:2px 10px;border-radius:10px;color:#fff;margin-right:8px;background:' +
			(ok ? '#2e9d4f' : '#8a8f99')
	}, text);
}

function renderStatus(st) {
	var port = uci.get('iperf3', 'main', 'web_port') || '5280';
	return [
		badge(st.web ? _('测速网页：运行中 (端口 %s)').format(port) : _('测速网页：未运行'), st.web),
		badge(st.server ? _('自启服务端：运行中') : _('自启服务端：未运行'), st.server)
	];
}

function openWeb() {
	var port = uci.get('iperf3', 'main', 'web_port') || '5280';
	var host = location.hostname;
	if (host.indexOf(':') >= 0 && host.charAt(0) !== '[')
		host = '[' + host + ']';
	window.open('http://' + host + ':' + port + '/', '_blank');
}

return view.extend({
	load: function() {
		return Promise.all([ getStatus(), uci.load('iperf3') ]).then(function(r) { return r[0]; });
	},

	render: function(status) {
		var m, s, o;

		m = new form.Map('iperf3', _('iperf3 测速'),
			_('基于 iperf3 的网页测速工具：可作为服务端或客户端，支持 TCP/UDP、多线程、反向/双向，并实时显示速率曲线。') + ' ' +
			_('两台路由器各装一份即可互相测速。'));

		s = m.section(form.NamedSection, 'main', 'iperf3');
		s.anonymous = true;
		s.addremove = false;

		o = s.option(form.DummyValue, '_status', _('运行状态'));
		o.rawhtml = true;
		o.cfgvalue = function() {
			return E('span', { 'id': 'iperf3-status' }, renderStatus(status));
		};

		o = s.option(form.Button, '_open', _('网页测速'));
		o.inputtitle = _('打开测速网页');
		o.inputstyle = 'apply';
		o.description = _('在新标签页打开测速页面（需先启用并保存应用下面的“测速网页”）。');
		o.onclick = function() { openWeb(); };

		o = s.option(form.Flag, 'web_enabled', _('启用测速网页'),
			_('启动一个独立的 uhttpd 实例提供测速页面，页面里可启动/停止服务端、或连接其他 iperf3 服务端测速。'));
		o.rmempty = false;

		o = s.option(form.Value, 'web_port', _('网页端口'));
		o.datatype = 'port';
		o.placeholder = '5280';
		o.default = '5280';
		o.rmempty = false;
		o.depends('web_enabled', '1');

		o = s.option(form.Flag, 'web_auth', _('网页需要登录'),
			_('使用 root 账号和密码做 HTTP 基本认证。请务必先给 root 设置密码；关闭后同网段任何人都能操作测速页面。'));
		o.default = '1';
		o.depends('web_enabled', '1');

		o = s.option(form.Flag, 'wan_web', _('允许 WAN 访问网页'),
			_('自动添加防火墙规则，放行 WAN 侧访问网页端口。'));
		o.depends('web_enabled', '1');

		o = s.option(form.Flag, 'server_autostart', _('开机自启 iperf3 服务端'),
			_('也可以不勾选，直接在测速网页里手动启动/停止服务端。'));

		o = s.option(form.Value, 'server_port', _('服务端端口'));
		o.datatype = 'port';
		o.placeholder = '5201';
		o.default = '5201';

		o = s.option(form.Flag, 'wan_server', _('允许 WAN 访问服务端'),
			_('自动添加防火墙规则，放行 WAN 侧访问上面的服务端端口 (TCP+UDP)。\n如果对端路由器接在本机 WAN 口下，需要勾选。'));

		poll.add(function() {
			return getStatus().then(function(st) {
				var el = document.getElementById('iperf3-status');
				if (el) {
					while (el.firstChild) el.removeChild(el.firstChild);
					renderStatus(st).forEach(function(n) { el.appendChild(n); });
				}
			});
		}, 5);

		return m.render();
	}
});
