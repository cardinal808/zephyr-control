// node_modules/@lit/reactive-element/css-tag.js
var e = globalThis, t = e.ShadowRoot && (e.ShadyCSS === void 0 || e.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, n = Symbol(), r = /* @__PURE__ */ new WeakMap(), i = class {
	constructor(e, t, r) {
		if (this._$cssResult$ = !0, r !== n) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
		this.cssText = e, this.t = t;
	}
	get styleSheet() {
		let e = this.o, n = this.t;
		if (t && e === void 0) {
			let t = n !== void 0 && n.length === 1;
			t && (e = r.get(n)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), t && r.set(n, e));
		}
		return e;
	}
	toString() {
		return this.cssText;
	}
}, a = (e) => new i(typeof e == "string" ? e : e + "", void 0, n), o = (e, ...t) => new i(e.length === 1 ? e[0] : t.reduce((t, n, r) => t + ((e) => {
	if (!0 === e._$cssResult$) return e.cssText;
	if (typeof e == "number") return e;
	throw Error("Value passed to 'css' function must be a 'css' function result: " + e + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
})(n) + e[r + 1], e[0]), e, n), s = (n, r) => {
	if (t) n.adoptedStyleSheets = r.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
	else for (let t of r) {
		let r = document.createElement("style"), i = e.litNonce;
		i !== void 0 && r.setAttribute("nonce", i), r.textContent = t.cssText, n.appendChild(r);
	}
}, c = t ? (e) => e : (e) => e instanceof CSSStyleSheet ? ((e) => {
	let t = "";
	for (let n of e.cssRules) t += n.cssText;
	return a(t);
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: ee, getOwnPropertySymbols: f, getPrototypeOf: te } = Object, p = globalThis, m = p.trustedTypes, ne = m ? m.emptyScript : "", re = p.reactiveElementPolyfillSupport, h = (e, t) => e, g = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? ne : null;
				break;
			case Object:
			case Array: e = e == null ? e : JSON.stringify(e);
		}
		return e;
	},
	fromAttribute(e, t) {
		let n = e;
		switch (t) {
			case Boolean:
				n = e !== null;
				break;
			case Number:
				n = e === null ? null : Number(e);
				break;
			case Object:
			case Array: try {
				n = JSON.parse(e);
			} catch {
				n = null;
			}
		}
		return n;
	}
}, _ = (e, t) => !l(e, t), ie = {
	attribute: !0,
	type: String,
	converter: g,
	reflect: !1,
	useDefault: !1,
	hasChanged: _
};
Symbol.metadata ??= Symbol("metadata"), p.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var v = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = ie) {
		if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
			let n = Symbol(), r = this.getPropertyDescriptor(e, n, t);
			r !== void 0 && u(this.prototype, e, r);
		}
	}
	static getPropertyDescriptor(e, t, n) {
		let { get: r, set: i } = d(this.prototype, e) ?? {
			get() {
				return this[t];
			},
			set(e) {
				this[t] = e;
			}
		};
		return {
			get: r,
			set(t) {
				let a = r?.call(this);
				i?.call(this, t), this.requestUpdate(e, a, n);
			},
			configurable: !0,
			enumerable: !0
		};
	}
	static getPropertyOptions(e) {
		return this.elementProperties.get(e) ?? ie;
	}
	static _$Ei() {
		if (this.hasOwnProperty(h("elementProperties"))) return;
		let e = te(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(h("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(h("properties"))) {
			let e = this.properties, t = [...ee(e), ...f(e)];
			for (let n of t) this.createProperty(n, e[n]);
		}
		let e = this[Symbol.metadata];
		if (e !== null) {
			let t = litPropertyMetadata.get(e);
			if (t !== void 0) for (let [e, n] of t) this.elementProperties.set(e, n);
		}
		this._$Eh = /* @__PURE__ */ new Map();
		for (let [e, t] of this.elementProperties) {
			let n = this._$Eu(e, t);
			n !== void 0 && this._$Eh.set(n, e);
		}
		this.elementStyles = this.finalizeStyles(this.styles);
	}
	static finalizeStyles(e) {
		let t = [];
		if (Array.isArray(e)) {
			let n = new Set(e.flat(1 / 0).reverse());
			for (let e of n) t.unshift(c(e));
		} else e !== void 0 && t.push(c(e));
		return t;
	}
	static _$Eu(e, t) {
		let n = t.attribute;
		return !1 === n ? void 0 : typeof n == "string" ? n : typeof e == "string" ? e.toLowerCase() : void 0;
	}
	constructor() {
		super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
	}
	_$Ev() {
		this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
	}
	addController(e) {
		(this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
	}
	removeController(e) {
		this._$EO?.delete(e);
	}
	_$E_() {
		let e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
		for (let n of t.keys()) this.hasOwnProperty(n) && (e.set(n, this[n]), delete this[n]);
		e.size > 0 && (this._$Ep = e);
	}
	createRenderRoot() {
		let e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
		return s(e, this.constructor.elementStyles), e;
	}
	connectedCallback() {
		this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
	}
	enableUpdating(e) {}
	disconnectedCallback() {
		this._$EO?.forEach((e) => e.hostDisconnected?.());
	}
	attributeChangedCallback(e, t, n) {
		this._$AK(e, n);
	}
	_$ET(e, t) {
		let n = this.constructor.elementProperties.get(e), r = this.constructor._$Eu(e, n);
		if (r !== void 0 && !0 === n.reflect) {
			let i = (n.converter?.toAttribute === void 0 ? g : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? g : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? _)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
			this.C(e, t, n);
		}
		!1 === this.isUpdatePending && (this._$ES = this._$EP());
	}
	C(e, t, { useDefault: n, reflect: r, wrapped: i }, a) {
		n && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, a ?? t ?? this[e]), !0 !== i || a !== void 0) || (this._$AL.has(e) || (this.hasUpdated || n || (t = void 0), this._$AL.set(e, t)), !0 === r && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
	}
	async _$EP() {
		this.isUpdatePending = !0;
		try {
			await this._$ES;
		} catch (e) {
			Promise.reject(e);
		}
		let e = this.scheduleUpdate();
		return e != null && await e, !this.isUpdatePending;
	}
	scheduleUpdate() {
		return this.performUpdate();
	}
	performUpdate() {
		if (!this.isUpdatePending) return;
		if (!this.hasUpdated) {
			if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
				for (let [e, t] of this._$Ep) this[e] = t;
				this._$Ep = void 0;
			}
			let e = this.constructor.elementProperties;
			if (e.size > 0) for (let [t, n] of e) {
				let { wrapped: e } = n, r = this[t];
				!0 !== e || this._$AL.has(t) || r === void 0 || this.C(t, void 0, n, r);
			}
		}
		let e = !1, t = this._$AL;
		try {
			e = this.shouldUpdate(t), e ? (this.willUpdate(t), this._$EO?.forEach((e) => e.hostUpdate?.()), this.update(t)) : this._$EM();
		} catch (t) {
			throw e = !1, this._$EM(), t;
		}
		e && this._$AE(t);
	}
	willUpdate(e) {}
	_$AE(e) {
		this._$EO?.forEach((e) => e.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
	}
	_$EM() {
		this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
	}
	get updateComplete() {
		return this.getUpdateComplete();
	}
	getUpdateComplete() {
		return this._$ES;
	}
	shouldUpdate(e) {
		return !0;
	}
	update(e) {
		this._$Eq &&= this._$Eq.forEach((e) => this._$ET(e, this[e])), this._$EM();
	}
	updated(e) {}
	firstUpdated(e) {}
};
v.elementStyles = [], v.shadowRootOptions = { mode: "open" }, v[h("elementProperties")] = /* @__PURE__ */ new Map(), v[h("finalized")] = /* @__PURE__ */ new Map(), re?.({ ReactiveElement: v }), (p.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/lit-html/lit-html.js
var ae = globalThis, oe = (e) => e, y = ae.trustedTypes, se = y ? y.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, ce = "$lit$", b = `lit$${Math.random().toFixed(9).slice(2)}$`, le = "?" + b, ue = `<${le}>`, x = document, S = () => x.createComment(""), C = (e) => e === null || typeof e != "object" && typeof e != "function", w = Array.isArray, de = (e) => w(e) || typeof e?.[Symbol.iterator] == "function", T = "[ 	\n\f\r]", E = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, fe = /-->/g, pe = />/g, D = RegExp(`>|${T}(?:([^\\s"'>=/]+)(${T}*=${T}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), me = /'/g, he = /"/g, ge = /^(?:script|style|textarea|title)$/i, _e = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), O = _e(1), ve = _e(2), k = Symbol.for("lit-noChange"), A = Symbol.for("lit-nothing"), ye = /* @__PURE__ */ new WeakMap(), j = x.createTreeWalker(x, 129);
function be(e, t) {
	if (!w(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return se === void 0 ? t : se.createHTML(t);
}
var xe = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = E;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === E ? c[1] === "!--" ? o = fe : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = D) : (ge.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = D) : o = pe : o === D ? c[0] === ">" ? (o = i ?? E, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? D : c[3] === "\"" ? he : me) : o === he || o === me ? o = D : o === fe || o === pe ? o = E : (o = D, i = void 0);
		let d = o === D && e[t + 1].startsWith("/>") ? " " : "";
		a += o === E ? n + ue : l >= 0 ? (r.push(s), n.slice(0, l) + ce + n.slice(l) + b + d) : n + b + (l === -2 ? t : d);
	}
	return [be(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, Se = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = xe(t, n);
		if (this.el = e.createElement(l, r), j.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = j.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(ce)) {
					let t = u[o++], n = i.getAttribute(e).split(b), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? Te : r[1] === "?" ? Ee : r[1] === "@" ? De : N
					}), i.removeAttribute(e);
				} else e.startsWith(b) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (ge.test(i.tagName)) {
					let e = i.textContent.split(b), t = e.length - 1;
					if (t > 0) {
						i.textContent = y ? y.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], S()), j.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], S());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === le) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(b, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += b.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = x.createElement("template");
		return n.innerHTML = e, n;
	}
};
function M(e, t, n = e, r) {
	if (t === k) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = C(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = M(e, i._$AS(e, t.values), i, r)), t;
}
var Ce = class {
	constructor(e, t) {
		this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = t;
	}
	get parentNode() {
		return this._$AM.parentNode;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	u(e) {
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? x).importNode(t, !0);
		j.currentNode = r;
		let i = j.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new we(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new Oe(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = j.nextNode(), a++);
		}
		return j.currentNode = x, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, we = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
	}
	get parentNode() {
		let e = this._$AA.parentNode, t = this._$AM;
		return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
	}
	get startNode() {
		return this._$AA;
	}
	get endNode() {
		return this._$AB;
	}
	_$AI(e, t = this) {
		e = M(this, e, t), C(e) ? e === A || e == null || e === "" ? (this._$AH !== A && this._$AR(), this._$AH = A) : e !== this._$AH && e !== k && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? de(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== A && C(this._$AH) ? this._$AA.nextSibling.data = e : this.T(x.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = Se.createElement(be(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new Ce(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = ye.get(e.strings);
		return t === void 0 && ye.set(e.strings, t = new Se(e)), t;
	}
	k(t) {
		w(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(S()), this.O(S()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = oe(e).nextSibling;
			oe(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, N = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = A, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = A;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = M(this, e, t, 0), a = !C(e) || e !== this._$AH && e !== k, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = M(this, r[n + o], t, o), s === k && (s = this._$AH[o]), a ||= !C(s) || s !== this._$AH[o], s === A ? e = A : e !== A && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, Te = class extends N {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === A ? void 0 : e;
	}
}, Ee = class extends N {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== A);
	}
}, De = class extends N {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = M(this, e, t, 0) ?? A) === k) return;
		let n = this._$AH, r = e === A && n !== A || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== A && (n === A || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, Oe = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		M(this, e);
	}
};
(0, ae.litHtmlPolyfillSupport)?.(Se, we), (ae.litHtmlVersions ??= []).push("3.3.3");
var ke = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new we(t.insertBefore(S(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, Ae = globalThis, P = class extends v {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = ke(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return k;
	}
};
P._$litElement$ = !0, P.finalized = !0, Ae.litElementHydrateSupport?.({ LitElement: P }), (0, Ae.litElementPolyfillSupport)?.({ LitElement: P }), (Ae.litElementVersions ??= []).push("4.2.2");
// node_modules/@lit/reactive-element/decorators/property.js
var je = {
	attribute: !0,
	type: String,
	converter: g,
	reflect: !1,
	hasChanged: _
}, Me = (e = je, t, n) => {
	let { kind: r, metadata: i } = n, a = globalThis.litPropertyMetadata.get(i);
	if (a === void 0 && globalThis.litPropertyMetadata.set(i, a = /* @__PURE__ */ new Map()), r === "setter" && ((e = Object.create(e)).wrapped = !0), a.set(n.name, e), r === "accessor") {
		let { name: r } = n;
		return {
			set(n) {
				let i = t.get.call(this);
				t.set.call(this, n), this.requestUpdate(r, i, e, !0, n);
			},
			init(t) {
				return t !== void 0 && this.C(r, void 0, e, t), t;
			}
		};
	}
	if (r === "setter") {
		let { name: r } = n;
		return function(n) {
			let i = this[r];
			t.call(this, n), this.requestUpdate(r, i, e, !0, n);
		};
	}
	throw Error("Unsupported decorator location: " + r);
};
function F(e) {
	return (t, n) => typeof n == "object" ? Me(e, t, n) : ((e, t, n) => {
		let r = t.hasOwnProperty(n);
		return t.constructor.createProperty(n, e), r ? Object.getOwnPropertyDescriptor(t, n) : void 0;
	})(e, t, n);
}
// node_modules/@lit/reactive-element/decorators/state.js
function I(e) {
	return F({
		...e,
		state: !0,
		attribute: !1
	});
}
// src/appliances.ts
function Ne(e) {
	switch (e) {
		case "running":
		case "done": return "good";
		case "planned": return "info";
		case "waiting":
		case "starting":
		case "shadow": return "warn";
		case "failed": return "bad";
		default: return "neutral";
	}
}
function Pe(e) {
	switch (e) {
		case "planned": return [
			"plan",
			"start_now",
			"cancel"
		];
		case "waiting":
		case "starting":
		case "shadow": return ["start_now", "cancel"];
		case "running": return [];
		default: return ["plan", "start_now"];
	}
}
function Fe(e, t) {
	if (!e) return null;
	let n = Date.parse(e);
	return Number.isNaN(n) || n <= t ? null : Math.ceil((n - t) / 6e4);
}
var Ie = /* @__PURE__ */ new Set([
	"remote_start_off",
	"door_open",
	"unavailable",
	"start_unavailable",
	"start_refused",
	"unconfirmed",
	"not_ready",
	"too_late",
	"not_running"
]);
function Le(e) {
	if (!e) return null;
	let t = e.split(":").map((e) => e.trim());
	for (let e of t.reverse()) if (Ie.has(e)) return e;
	return null;
}
// src/api.ts
function Re(e) {
	return e && typeof e == "object" && "code" in e ? String(e.code) : null;
}
function L(e) {
	return e && typeof e == "object" && "message" in e ? String(e.message) : String(e);
}
// src/bar.ts
var ze = (e) => Math.min(1, Math.max(0, e));
function Be(e, t) {
	let n = /^(\d{1,2}):(\d{2})/.exec(e);
	if (!n) return null;
	let r = new Date(t);
	return r.setHours(Number(n[1]), Number(n[2]), 0, 0), r.getTime() < t && r.setDate(r.getDate() + 1), r.getTime();
}
function Ve(e, t, n, r, i, a, o) {
	let s = Date.parse(e), c = Date.parse(t);
	if (Number.isNaN(s) || Number.isNaN(c) || c <= s) return null;
	let l = (e) => (e - s) / (c - s), u = (e, t) => {
		let n = e ? Date.parse(e) : NaN, r = t ? Date.parse(t) : NaN;
		return Number.isNaN(n) || Number.isNaN(r) || r <= s || n >= c ? null : {
			from: ze(l(n)),
			to: ze(l(r))
		};
	}, d = u(n, r), ee = d ? null : u(i, a);
	if (!d && !ee) return null;
	let f = o ? Be(o, s) : null, te = f !== null && f <= c ? l(f) : null, p = [], m = new Date(s);
	m.setMinutes(0, 0, 0), m.setHours(Math.ceil((m.getHours() + 1) / 6) * 6);
	for (let e = m.getTime(); e < c; e += 216e5) {
		let t = l(e);
		t > .08 && t < .86 && p.push({
			at: t,
			ms: e
		});
	}
	return {
		span: d ?? ee,
		window: !d,
		goal: te,
		ticks: p
	};
}
// src/define.ts
function R(e) {
	return (t) => (customElements.get(e) || customElements.define(e, t), t);
}
// src/format.ts
function z(e, t, n = Date.now()) {
	if (!e) return null;
	let r = new Date(e);
	if (Number.isNaN(r.getTime())) return null;
	let i = r.toDateString() === new Date(n).toDateString();
	return new Intl.DateTimeFormat(t, {
		...i ? {} : { weekday: "short" },
		hour: "2-digit",
		minute: "2-digit"
	}).format(r);
}
function B(e, t) {
	return new Intl.DateTimeFormat(t, {
		hour: "2-digit",
		minute: "2-digit"
	}).format(new Date(e));
}
function He(e, t, n) {
	return new Intl.NumberFormat(t, {
		minimumFractionDigits: n,
		maximumFractionDigits: n
	}).format(e);
}
function V(e, t) {
	let n = new Intl.NumberFormat(t, {
		style: "currency",
		currency: "EUR",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	}).format(Math.abs(e));
	return e < 0 ? "−" + n : n;
}
// src/i18n.ts
var Ue = {
	nl: {
		title: "Zephyr Control",
		tabs: {
			appliances: "Apparaten",
			charger: "Laadpaal",
			settings: "Instellingen"
		},
		link: {
			ok: "Verbonden met ZEPHYR",
			missing: "ZEPHYR is niet geïnstalleerd of niet geladen.",
			too_old: "ZEPHYR is te oud voor deze versie van Control. Werk ZEPHYR bij.",
			unsupported: "Deze versie van Control kent de versie van ZEPHYR niet. Werk Zephyr Control bij.",
			error: "Geen verbinding met ZEPHYR."
		},
		loading: "Laden…",
		reloading: "Zephyr Control wordt opnieuw geladen…",
		not_loaded: "Zephyr Control is niet geladen. Kijk bij Instellingen → Apparaten en diensten.",
		state: {
			idle: "Niets gepland",
			planned: "Gepland",
			waiting: "Wacht tot hij klaar is",
			starting: "Start",
			running: "Draait",
			done: "Klaar",
			failed: "Mislukt",
			shadow: "Zou nu starten (schaduw)"
		},
		sub: {
			done_by: "Klaar om {time}",
			last_finished: "Laatst klaar {time}"
		},
		label: {
			start: "Start",
			planned_start: "Geplande start",
			finish: "Klaar",
			started: "Gestart",
			window: "Mag draaien",
			window_value: "{from} – {to}",
			cost: "Kosten",
			cost_now: "Nu starten zou kosten",
			now: "nu"
		},
		button: {
			plan: "Plannen…",
			change: "Plan wijzigen",
			start_now: "Nu starten",
			cancel: "Annuleren"
		},
		shadow: "Schaduw: toont alleen, start niets.",
		left: "Nog {minutes} min, daarna wordt de start overgeslagen.",
		reason: {
			remote_start_off: "Op afstand starten staat uit. Zet het aan op het apparaat; Control start hem dan meteen.",
			door_open: "De deur staat open. Doe hem dicht; Control start hem dan meteen.",
			unavailable: "Het apparaat is niet bereikbaar.",
			start_unavailable: "Het apparaat kan nu niet op afstand gestart worden.",
			start_refused: "Het apparaat weigerde de start.",
			unconfirmed: "Gestart, maar Control zag nog geen vermogen of status.",
			not_ready: "Het apparaat was niet op tijd klaar om te starten.",
			too_late: "De start kwam te laat.",
			not_running: "Het apparaat draaide niet na de start."
		},
		dialog: {
			title: "{name} plannen",
			earliest: "Niet eerder dan",
			earliest_now: "nu",
			done_by: "Klaar om",
			runs: "Hoeveel keer",
			run_n: "{n} keer",
			learned: "geleerd: {what}",
			minutes: "{n} min",
			kwh: "{n} kWh",
			proposal: "Voorstel van ZEPHYR",
			asking: "ZEPHYR rekent…",
			solar: "{pct}% op zon",
			cheaper: "{amount} goedkoper dan nu starten",
			unreachable: "Niet haalbaar vóór {time}. ZEPHYR plant zo vroeg mogelijk.",
			cancel: "Annuleren",
			plan: "Plannen"
		},
		failed: "Lukte niet: {error}",
		empty_title: "Nog geen apparaten",
		empty_text: "Voeg je wasmachine, droger of vaatwasser toe. Zephyr Control start hem dan op het moment dat ZEPHYR plant.",
		empty_ask_admin: "Vraag een beheerder om een apparaat toe te voegen.",
		settings: {
			appliances: "Apparaten",
			add: "Apparaat toevoegen",
			change: "Wijzigen",
			remove: "Verwijderen",
			remove_ask: "{name} verwijderen? Control start hem dan niet meer.",
			remove_yes: "Verwijderen",
			remove_no: "Niet verwijderen",
			shadow: "Schaduw",
			ready_by: "klaar om {time}",
			link: "Verbinding met ZEPHYR",
			link_state: "Stand",
			link_ok: "Verbonden",
			zephyr: "ZEPHYR",
			control: "Zephyr Control",
			admin_only: "Alleen een beheerder kan apparaten toevoegen of wijzigen."
		},
		kind: {
			washer: "Wasmachine",
			dryer: "Droger",
			dishwasher: "Vaatwasser"
		},
		flow: {
			step: "Stap {n} van {total}",
			title: {
				user: "Apparaat toevoegen",
				details: "{name} koppelen",
				entities: "Gevonden bij {name}",
				reconfigure: "{name} wijzigen"
			},
			entities_note: "Control zocht deze entiteiten bij het apparaat. Kijk of ze kloppen.",
			advanced: "Geavanceerd",
			choose: "Kies…",
			none: "(geen)",
			cancel: "Annuleren",
			next: "Volgende",
			add: "Toevoegen",
			save: "Opslaan",
			field: {
				name: "Naam",
				kind: "Soort",
				adapter: "Via",
				device_id: "Apparaat ({adapter})",
				zephyr_appliance: "Apparaat in ZEPHYR",
				done_by: "Klaar om",
				mode: "Stand",
				running_w: "Draait boven",
				confirm_within: "Bevestigen binnen",
				start_grace: "Max. later starten",
				switch_entity: "Schakelaar (stekker)",
				power_entity: "Vermogenssensor",
				start_entity: "Start",
				ready_entity: "Op afstand starten",
				door_entity: "Deur",
				status_entity: "Status"
			},
			hint: {
				adapter: "De integratie van het merk in Home Assistant, of een slimme stekker.",
				zephyr_appliance: "De naam van het geplande apparaat in ZEPHYR dat Control start.",
				done_by: "Leeg = het venster van dit apparaat in ZEPHYR.",
				mode: "Schaduw: alleen tonen wat Control zou doen."
			},
			option: {
				kind: {
					washer: "Wasmachine",
					dryer: "Droger",
					dishwasher: "Vaatwasser"
				},
				adapter: {
					home_connect: "Home Connect",
					miele: "Miele",
					plug: "Slimme stekker",
					generic: "Anders"
				},
				mode: {
					control: "Sturen",
					shadow: "Schaduw"
				}
			},
			error: {
				zephyr_appliance_required: "Vul de naam van het apparaat in ZEPHYR in.",
				zephyr_appliance_taken: "Een ander apparaat in Control volgt dit ZEPHYR-apparaat al.",
				device_required: "Kies het apparaat.",
				plug_entities_required: "Kies de schakelaar en de vermogenssensor van de stekker.",
				start_entity_required: "Kies wat het apparaat start.",
				running_w_positive: "Het vermogen moet boven 0 W liggen.",
				unknown_kind: "Onbekende soort.",
				unknown_adapter: "Onbekende adapter.",
				unknown_mode: "Onbekende stand."
			}
		},
		charger: {
			state: {
				idle: "Geen auto",
				connected: "Auto aangesloten",
				charging: "Laadt",
				done: "Klaar",
				blocked: "Geblokkeerd",
				solar: "Alleen zon"
			},
			mode: {
				plan: "Volgens plan",
				now: "Nu laden",
				solar: "Alleen zon",
				off: "Niet laden"
			},
			modes: "Laden",
			connected_at: "Auto aangesloten om {time}",
			last_session: "Laatste sessie: {energy}, klaar {time}",
			on_connect: "Bij aansluiten",
			connect_hint: "Sluit de auto aan; Control plant dan het laden vóór {time}.",
			connect_hint_plain: "Sluit de auto aan; Control plant dan het laden.",
			of_planned: "van {power} gepland",
			now: "nu",
			solar_surplus: "zon-overschot",
			ready_by: "Klaar om {time}",
			goal_kwh: "+{n} kWh erbij",
			goal_soc: "laden tot {n}%",
			adjust: "Aanpassen",
			charged_of: "{charged} van {total} geladen",
			remaining: "Nog nodig",
			planned: "Gepland",
			cost: "Kosten van het plan",
			on_time: "Op tijd klaar",
			yes: "Ja",
			no: "Nee",
			legend_plan: "Laden volgens plan",
			legend_solar: "Laden op zon",
			legend_ready: "Klaar om",
			reason: {
				grid_limit: "Minder snel: het net zit vol. Control laadt weer sneller zodra er ruimte is.",
				no_headroom: "Even niet: er is geen ruimte op het net. Control laadt zodra er ruimte is.",
				other_captain: "Iemand anders stuurt de laadpaal (bijvoorbeeld de app van de laadpaal). Kies een stand om het over te nemen.",
				charger_smart_mode: "De laadpaal volgt zijn eigen slim laden. Zet dat uit in de app van de laadpaal, dan stuurt Control.",
				evcc_found: "EVCC stuurt deze laadpaal ook. Kies een stand om het over te nemen, of laat EVCC het doen.",
				plan_failed: "ZEPHYR kon geen plan maken. Control probeert het opnieuw."
			},
			continuous: "De auto laadt na een pauze niet vanzelf verder. Control plant daarom zonder pauzes.",
			unreachable: "Niet op tijd vol: {goal} past niet vóór {time}. Control laadt zoveel mogelijk.",
			dialog: {
				title: "Laden aanpassen",
				ready_by: "Klaar om",
				goal_kwh: "Erbij",
				goal_soc: "Laden tot",
				replan: "ZEPHYR rekent het plan opnieuw uit na opslaan.",
				cancel: "Annuleren",
				save: "Opslaan"
			}
		}
	},
	en: {
		title: "Zephyr Control",
		tabs: {
			appliances: "Appliances",
			charger: "Charger",
			settings: "Settings"
		},
		link: {
			ok: "Connected to ZEPHYR",
			missing: "ZEPHYR is not installed or not loaded.",
			too_old: "ZEPHYR is too old for this version of Control. Update ZEPHYR.",
			unsupported: "This version of Control does not know ZEPHYR's version. Update Zephyr Control.",
			error: "No connection with ZEPHYR."
		},
		loading: "Loading…",
		reloading: "Zephyr Control is reloading…",
		not_loaded: "Zephyr Control is not loaded. Check Settings → Devices & services.",
		state: {
			idle: "Nothing planned",
			planned: "Planned",
			waiting: "Waiting until ready",
			starting: "Starting",
			running: "Running",
			done: "Done",
			failed: "Failed",
			shadow: "Would start now (shadow)"
		},
		sub: {
			done_by: "Ready by {time}",
			last_finished: "Last done {time}"
		},
		label: {
			start: "Start",
			planned_start: "Planned start",
			finish: "Ready",
			started: "Started",
			window: "May run",
			window_value: "{from} – {to}",
			cost: "Cost",
			cost_now: "Starting now would cost",
			now: "now"
		},
		button: {
			plan: "Plan…",
			change: "Change plan",
			start_now: "Start now",
			cancel: "Cancel"
		},
		shadow: "Shadow: shows only, starts nothing.",
		left: "{minutes} min left, then the start is skipped.",
		reason: {
			remote_start_off: "Remote start is off. Turn it on at the appliance; Control then starts it right away.",
			door_open: "The door is open. Close it; Control then starts it right away.",
			unavailable: "The appliance cannot be reached.",
			start_unavailable: "The appliance cannot be started remotely right now.",
			start_refused: "The appliance refused the start.",
			unconfirmed: "Started, but Control saw no power or status yet.",
			not_ready: "The appliance was not ready in time.",
			too_late: "The start came too late.",
			not_running: "The appliance did not run after the start."
		},
		dialog: {
			title: "Plan {name}",
			earliest: "Not before",
			earliest_now: "now",
			done_by: "Ready by",
			runs: "How many times",
			run_n: "{n}×",
			learned: "learned: {what}",
			minutes: "{n} min",
			kwh: "{n} kWh",
			proposal: "ZEPHYR's proposal",
			asking: "ZEPHYR is calculating…",
			solar: "{pct}% on solar",
			cheaper: "{amount} cheaper than starting now",
			unreachable: "Not possible before {time}. ZEPHYR plans as early as it can.",
			cancel: "Cancel",
			plan: "Plan"
		},
		failed: "Did not work: {error}",
		empty_title: "No appliances yet",
		empty_text: "Add your washer, dryer or dishwasher. Zephyr Control then starts it when ZEPHYR plans.",
		empty_ask_admin: "Ask an administrator to add an appliance.",
		settings: {
			appliances: "Appliances",
			add: "Add appliance",
			change: "Change",
			remove: "Remove",
			remove_ask: "Remove {name}? Control will no longer start it.",
			remove_yes: "Remove",
			remove_no: "Keep",
			shadow: "Shadow",
			ready_by: "ready by {time}",
			link: "Connection with ZEPHYR",
			link_state: "State",
			link_ok: "Connected",
			zephyr: "ZEPHYR",
			control: "Zephyr Control",
			admin_only: "Only an administrator can add or change appliances."
		},
		kind: {
			washer: "Washer",
			dryer: "Dryer",
			dishwasher: "Dishwasher"
		},
		flow: {
			step: "Step {n} of {total}",
			title: {
				user: "Add appliance",
				details: "Connect {name}",
				entities: "Found on {name}",
				reconfigure: "Change {name}"
			},
			entities_note: "Control looked up these entities on the appliance. Check that they are right.",
			advanced: "Advanced",
			choose: "Choose…",
			none: "(none)",
			cancel: "Cancel",
			next: "Next",
			add: "Add",
			save: "Save",
			field: {
				name: "Name",
				kind: "Kind",
				adapter: "Via",
				device_id: "Device ({adapter})",
				zephyr_appliance: "Appliance in ZEPHYR",
				done_by: "Ready by",
				mode: "Mode",
				running_w: "Running above",
				confirm_within: "Confirm within",
				start_grace: "Start at most later by",
				switch_entity: "Switch (plug)",
				power_entity: "Power sensor",
				start_entity: "Start",
				ready_entity: "Remote start",
				door_entity: "Door",
				status_entity: "Status"
			},
			hint: {
				adapter: "The brand's integration in Home Assistant, or a smart plug.",
				zephyr_appliance: "The name of the planned appliance in ZEPHYR that Control starts.",
				done_by: "Empty = this appliance's window in ZEPHYR.",
				mode: "Shadow: only show what Control would do."
			},
			option: {
				kind: {
					washer: "Washer",
					dryer: "Dryer",
					dishwasher: "Dishwasher"
				},
				adapter: {
					home_connect: "Home Connect",
					miele: "Miele",
					plug: "Smart plug",
					generic: "Other"
				},
				mode: {
					control: "Control",
					shadow: "Shadow"
				}
			},
			error: {
				zephyr_appliance_required: "Enter the name of the appliance in ZEPHYR.",
				zephyr_appliance_taken: "Another appliance in Control already follows this ZEPHYR appliance.",
				device_required: "Choose the device.",
				plug_entities_required: "Choose the plug's switch and power sensor.",
				start_entity_required: "Choose what starts the appliance.",
				running_w_positive: "The power must be above 0 W.",
				unknown_kind: "Unknown kind.",
				unknown_adapter: "Unknown adapter.",
				unknown_mode: "Unknown mode."
			}
		},
		charger: {
			state: {
				idle: "No car",
				connected: "Car connected",
				charging: "Charging",
				done: "Done",
				blocked: "Blocked",
				solar: "Solar only"
			},
			mode: {
				plan: "By plan",
				now: "Charge now",
				solar: "Solar only",
				off: "Don't charge"
			},
			modes: "Charging",
			connected_at: "Car connected at {time}",
			last_session: "Last session: {energy}, done {time}",
			on_connect: "When the car is connected",
			connect_hint: "Connect the car; Control then plans charging before {time}.",
			connect_hint_plain: "Connect the car; Control then plans charging.",
			of_planned: "of {power} planned",
			now: "now",
			solar_surplus: "solar surplus",
			ready_by: "Ready by {time}",
			goal_kwh: "+{n} kWh",
			goal_soc: "charge to {n}%",
			adjust: "Adjust",
			charged_of: "{charged} of {total} charged",
			remaining: "Still needed",
			planned: "Planned",
			cost: "Cost of the plan",
			on_time: "Ready in time",
			yes: "Yes",
			no: "No",
			legend_plan: "Charging by plan",
			legend_solar: "Charging on solar",
			legend_ready: "Ready by",
			reason: {
				grid_limit: "Slower: the grid is full. Control charges faster again as soon as there is room.",
				no_headroom: "Paused: no room on the grid. Control charges as soon as there is room.",
				other_captain: "Someone else is driving the charger (for example the charger's app). Choose a mode to take over.",
				charger_smart_mode: "The charger follows its own smart charging. Turn that off in the charger's app, then Control drives it.",
				evcc_found: "EVCC also drives this charger. Choose a mode to take over, or leave it to EVCC.",
				plan_failed: "ZEPHYR could not make a plan. Control tries again."
			},
			continuous: "The car does not resume after a pause by itself. Control therefore plans without pauses.",
			unreachable: "Not full in time: {goal} does not fit before {time}. Control charges as much as it can.",
			dialog: {
				title: "Adjust charging",
				ready_by: "Ready by",
				goal_kwh: "Add",
				goal_soc: "Charge to",
				replan: "ZEPHYR plans again after saving.",
				cancel: "Cancel",
				save: "Save"
			}
		}
	}
};
function We(e) {
	return e?.toLowerCase().startsWith("nl") ? "nl" : "en";
}
function H(e, t, n = {}) {
	let r = (e) => {
		let n = e;
		for (let e of t.split(".")) {
			if (typeof n != "object" || !n) return;
			n = n[e];
		}
		return typeof n == "string" ? n : void 0;
	};
	return (r(Ue[e]) ?? r(Ue.en) ?? t).replace(/\{(\w+)\}/g, (e, t) => t in n ? String(n[t]) : e);
}
// src/theme.ts
var U = o`
  :host {
    --z-bg: #f4f5f2;
    --z-card: #ffffff;
    --z-border: #e1e4de;
    --z-text: #1a1e1c;
    --z-muted: #565d59;
    --z-track: #e8ebe6;
    --z-on-text: #ffffff;
    --z-warn-bg: #fdebd5;
    --z-warn-text: #5c3300;
    --z-info-bg: #eef3fb;
    --z-info-text: #1a3a6e;
    --z-ok: #16917a;
    --z-accent: #1f5fc4;
    --z-on-accent: #ffffff;
    --z-goal: #c62828;
    --z-empty: #a7b0b8;
    --z-solar: #f2c230;
    --z-good-bg: #ddf2ec;
    --z-good-text: #0b5a4b;
    --z-bad-bg: #fbdcdc;
    --z-bad-text: #7a1414;
    --z-font: Inter, system-ui, -apple-system, "Segoe UI", sans-serif;
    --z-font-head: "Space Grotesk", Inter, system-ui, sans-serif;
  }
  :host([dark]) {
    --z-bg: #0f1211;
    --z-card: #191d1b;
    --z-border: #2b312e;
    --z-text: #ecefec;
    --z-muted: #a4aca7;
    --z-track: #2b312e;
    --z-on-text: #0f1211;
    --z-warn-bg: #3a2a14;
    --z-warn-text: #f7d4a8;
    --z-info-bg: #1b2433;
    --z-info-text: #b6cff2;
    --z-ok: #65a69a;
    --z-accent: #668eb8;
    --z-on-accent: #0f1211;
    --z-goal: #ff7a7a;
    --z-empty: #56607a;
    --z-solar: #c5ab59;
    --z-good-bg: #163b33;
    --z-good-text: #9fe3cf;
    --z-bad-bg: #3d1a1a;
    --z-bad-text: #f5b4b4;
  }
`;
// \0@oxc-project+runtime@0.161.0/helpers/esm/decorate.js
function W(e, t, n, r) {
	var i = arguments.length, a = i < 3 ? t : r === null ? r = Object.getOwnPropertyDescriptor(t, n) : r, o;
	if (typeof Reflect == "object" && typeof Reflect.decorate == "function") a = Reflect.decorate(e, t, n, r);
	else for (var s = e.length - 1; s >= 0; s--) (o = e[s]) && (a = (i < 3 ? o(a) : i > 3 ? o(t, n, a) : o(t, n)) || a);
	return i > 3 && a && Object.defineProperty(t, n, a), a;
}
// src/dialog.ts
var G = class extends P {
	constructor(...e) {
		super(...e), this.language = "en", this.dark = !1, this.earliest = "", this.doneBy = "", this.runs = 1, this.preview = { kind: "asking" }, this.busy = !1, this.error = "", this.seq = 0, this.onKey = (e) => {
			e.key === "Escape" && this.close();
		};
	}
	connectedCallback() {
		super.connectedCallback(), this.doneBy = this.appliance?.done_by ?? "", this.addEventListener("keydown", this.onKey), this.ask();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.removeEventListener("keydown", this.onKey), window.clearTimeout(this.timer);
	}
	firstUpdated() {
		this.renderRoot.querySelector("input")?.focus();
	}
	request() {
		return {
			appliance_id: this.appliance?.id ?? "",
			earliest: this.earliest || null,
			done_by: this.doneBy || null,
			runs: this.runs
		};
	}
	ask() {
		window.clearTimeout(this.timer), this.preview.kind !== "none" && (this.preview = { kind: "asking" }, this.timer = window.setTimeout(async () => {
			let e = ++this.seq;
			try {
				let t = await this.hass.callWS({
					type: "zephyr_control/plan_preview",
					...this.request()
				});
				e === this.seq && (this.preview = {
					kind: "ok",
					preview: t
				});
			} catch (t) {
				if (e !== this.seq) return;
				this.preview = Re(t) === "preview_unsupported" ? { kind: "none" } : {
					kind: "error",
					text: L(t)
				};
			}
		}, 300));
	}
	async plan() {
		this.busy = !0, this.error = "";
		try {
			await this.hass.callWS({
				type: "zephyr_control/plan",
				...this.request()
			}), this.close();
		} catch (e) {
			this.error = H(this.language, "failed", { error: L(e) });
		} finally {
			this.busy = !1;
		}
	}
	close() {
		this.dispatchEvent(new CustomEvent("closed", {
			bubbles: !0,
			composed: !0
		}));
	}
	get locale() {
		return this.hass?.locale?.language ?? this.hass?.language ?? this.language;
	}
	render() {
		let e = this.language, t = this.appliance;
		return t ? O`
      <div class="scrim" @click=${this.close}></div>
      <div class="box" role="dialog" aria-modal="true" aria-labelledby="title">
        <h2 id="title">${H(e, "dialog.title", { name: t.name })}</h2>
        <div class="two">
          <label
            >${H(e, "dialog.earliest")}
            <input
              type="time"
              .value=${this.earliest}
              placeholder=${H(e, "dialog.earliest_now")}
              @change=${(e) => {
			this.earliest = e.target.value, this.ask();
		}}
          /></label>
          <label
            >${H(e, "dialog.done_by")}
            <input
              type="time"
              .value=${this.doneBy}
              @change=${(e) => {
			this.doneBy = e.target.value, this.ask();
		}}
          /></label>
        </div>
        <label
          >${H(e, "dialog.runs")}
          <select
            @change=${(e) => {
			this.runs = Number(e.target.value), this.ask();
		}}
          >
            ${[
			1,
			2,
			3,
			4,
			5
		].map((n) => O`<option value=${n} ?selected=${n === this.runs}>
                  ${H(e, "dialog.run_n", { n })}${n === 1 ? this.learned(t) : ""}
                </option>`)}
          </select>
        </label>
        ${this.proposal()}
        ${this.error ? O`<div class="note bad">${this.error}</div>` : A}
        <div class="actions">
          <button class="quiet" @click=${this.close}>
            ${H(e, "dialog.cancel")}
          </button>
          <button class="main" ?disabled=${this.busy} @click=${this.plan}>
            ${H(e, "dialog.plan")}
          </button>
        </div>
      </div>
    ` : O``;
	}
	learned(e) {
		let t = e.profile;
		if (!t) return "";
		let n = [];
		return t.duration_min !== null && n.push(H(this.language, "dialog.minutes", { n: t.duration_min })), t.energy_kwh !== null && n.push(H(this.language, "dialog.kwh", { n: He(t.energy_kwh, this.locale, 1) })), n.length ? ` (${H(this.language, "dialog.learned", { what: n.join(", ") })})` : "";
	}
	proposal() {
		let e = this.language, t = this.preview;
		if (t.kind === "none") return A;
		if (t.kind === "asking") return O`<div class="proposal muted">${H(e, "dialog.asking")}</div>`;
		if (t.kind === "error") return O`<div class="note bad">${H(e, "failed", { error: t.text })}</div>`;
		let n = t.preview, r = z(n.start, this.locale), i = z(n.finish, this.locale), a = n.cost_eur !== null && n.cost_now_eur !== null && n.cost_now_eur > n.cost_eur ? n.cost_now_eur - n.cost_eur : null, o = [];
		return n.solar_share !== null && n.solar_share >= .05 && o.push(H(e, "dialog.solar", { pct: Math.round(n.solar_share * 100) })), a !== null && o.push(H(e, "dialog.cheaper", { amount: V(a, this.locale) })), O`<div class="proposal">
      <span class="muted small">${H(e, "dialog.proposal")}</span>
      <div class="stats">
        ${r ? Ge(H(e, "label.start"), r) : A}
        ${i ? Ge(H(e, "label.finish"), i) : A}
        ${n.cost_eur === null ? A : Ge(H(e, "label.cost"), V(n.cost_eur, this.locale))}
      </div>
      ${!n.reachable && this.doneBy ? O`<span class="warn-text"
            >${H(e, "dialog.unreachable", { time: this.doneBy })}</span
          >` : o.length ? O`<span class="good-text">${o.join("; ")}.</span>` : A}
    </div>`;
	}
	static {
		this.styles = [U, o`
      :host {
        position: fixed;
        inset: 0;
        z-index: 10;
        display: grid;
        place-items: center;
        font-family: var(--z-font);
        color: var(--z-text);
        font-size: 15px;
      }
      .scrim {
        position: absolute;
        inset: 0;
        background: rgb(0 0 0 / 0.4);
      }
      .box {
        position: relative;
        width: min(520px, calc(100vw - 24px));
        max-height: calc(100vh - 24px);
        overflow: auto;
        box-sizing: border-box;
        background: var(--z-card);
        border-radius: 16px;
        padding: 24px;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      h2 {
        margin: 0;
        font: 600 20px var(--z-font-head);
      }
      .two {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      label {
        display: grid;
        gap: 6px;
        font-size: 13px;
        color: var(--z-muted);
      }
      input,
      select {
        min-height: 44px;
        padding: 0 12px;
        border: 1px solid var(--z-border);
        border-radius: 10px;
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        font-size: 16px;
        color-scheme: light;
      }
      :host([dark]) input,
      :host([dark]) select {
        color-scheme: dark;
      }
      .proposal {
        background: var(--z-bg);
        border-radius: 12px;
        padding: 14px 16px;
        display: grid;
        gap: 10px;
      }
      .stats {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 28px;
      }
      .stat {
        display: grid;
        gap: 2px;
      }
      .value {
        font-size: 18px;
        font-weight: 600;
      }
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
      }
      .good-text {
        font-size: 14px;
        color: var(--z-good-text);
      }
      .warn-text {
        font-size: 14px;
        color: var(--z-warn-text);
      }
      .note.bad {
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
        font-size: 14px;
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      button {
        min-height: 44px;
        padding: 0 18px;
        border-radius: 10px;
        border: 0;
        font: inherit;
        cursor: pointer;
      }
      button.quiet {
        background: none;
        color: var(--z-text);
      }
      button.main {
        background: var(--z-accent);
        color: var(--z-on-accent);
        font-weight: 600;
      }
      button:disabled {
        opacity: 0.6;
        cursor: default;
      }
    `];
	}
};
W([F({ attribute: !1 })], G.prototype, "hass", void 0), W([F({ attribute: !1 })], G.prototype, "appliance", void 0), W([F({ attribute: !1 })], G.prototype, "language", void 0), W([F({
	type: Boolean,
	reflect: !0
})], G.prototype, "dark", void 0), W([I()], G.prototype, "earliest", void 0), W([I()], G.prototype, "doneBy", void 0), W([I()], G.prototype, "runs", void 0), W([I()], G.prototype, "preview", void 0), W([I()], G.prototype, "busy", void 0), W([I()], G.prototype, "error", void 0), G = W([R("zephyr-control-plan-dialog")], G);
function Ge(e, t) {
	return O`<div class="stat">
    <span class="muted small">${e}</span><span class="value">${t}</span>
  </div>`;
}
var Ke = "appliance", qe = /* @__PURE__ */ new Set([
	"running_w",
	"confirm_within",
	"start_grace",
	"power_entity"
]);
function Je(e) {
	let t = e.selector ?? {};
	return "text" in t ? "text" : "time" in t ? "time" : "number" in t ? "number" : "select" in t ? "choice" : "device" in t ? "device" : "entity" in t ? "entity" : "unknown";
}
function Ye(e) {
	let t = e.selector?.select?.options;
	return Array.isArray(t) ? t.map((e) => typeof e == "string" ? e : String(e.value)) : [];
}
function Xe(e) {
	let t = e.selector?.number?.unit_of_measurement;
	return typeof t == "string" ? t : null;
}
function Ze(e) {
	return e.description?.suggested_value ?? e.default ?? "";
}
function Qe(e) {
	return qe.has(e.name) ? !e.required || Ze(e) !== "" : !1;
}
function $e(e) {
	return e === "entities" ? 3 : e === "user" ? 1 : 2;
}
function et(e, t) {
	let n = {};
	for (let r of e) {
		let e = t[r.name];
		if (e != null && e !== "") {
			if (Je(r) === "number") {
				let t = Number(e);
				Number.isNaN(t) || (n[r.name] = t);
			} else Je(r) === "time" ? n[r.name] = /^\d{1,2}:\d{2}$/.test(String(e)) ? `${e}:00` : e : n[r.name] = e;
		}
	}
	return n;
}
function tt(e) {
	let t = /^(\d{1,2}):(\d{2})/.exec(String(e ?? ""));
	return t ? `${t[1].padStart(2, "0")}:${t[2]}` : "";
}
function nt(e, t, n) {
	return Object.values(e.devices ?? {}).filter((e) => !t || (e.config_entries ?? []).some((e) => n[e] === t)).map((e) => ({
		id: e.id,
		name: e.name_by_user || e.name || e.id
	})).sort((e, t) => e.name.localeCompare(t.name));
}
function rt(e, t) {
	let n = t ?? {}, r = Array.isArray(n.include_entities) ? n.include_entities : null, i = [].concat(n.domain ?? []).map(String).filter(Boolean), a = [].concat(n.device_class ?? []).map(String).filter(Boolean);
	return (r ?? Object.keys(e.states)).filter((t) => {
		let n = e.states[t];
		return !(!r && !n || i.length && !i.includes(t.split(".")[0]) || a.length && !a.includes(String(n?.attributes.device_class ?? "")));
	}).map((t) => ({
		id: t,
		name: String(e.states[t]?.attributes.friendly_name ?? t)
	})).sort((e, t) => e.name.localeCompare(t.name));
}
var K = "config/config_entries/subentries/flow";
function it(e, t) {
	return e.callApi("POST", K, {
		handler: [t, Ke],
		show_advanced_options: !1
	});
}
function at(e, t, n) {
	return e.callApi("POST", K, {
		handler: [t, Ke],
		show_advanced_options: !1,
		source: "reconfigure",
		subentry_id: n
	});
}
function ot(e, t, n) {
	return e.callApi("POST", `${K}/${t}`, n);
}
function st(e, t) {
	return e.callApi("DELETE", `${K}/${t}`);
}
function ct(e, t, n) {
	return e.callWS({
		type: "config_entries/subentries/delete",
		entry_id: t,
		subentry_id: n
	});
}
async function lt(e) {
	let t = await e.callWS({ type: "config_entries/get" }), n = {};
	for (let e of t) n[e.entry_id] = e.domain;
	return {
		controlEntryId: t.find((e) => e.domain === "zephyr_control")?.entry_id ?? null,
		domains: n
	};
}
// src/flow-dialog.ts
var ut = /* @__PURE__ */ new Set(["home_connect", "miele"]), q = class extends P {
	constructor(...e) {
		super(...e), this.language = "en", this.entryId = "", this.subentryId = "", this.applianceName = "", this.entryDomains = {}, this.dark = !1, this.step = null, this.values = {}, this.busy = !1, this.error = "", this.open = !1, this.name = "", this.adapter = "", this.done = !1, this.onKey = (e) => {
			e.key === "Escape" && this.cancel();
		};
	}
	connectedCallback() {
		super.connectedCallback(), this.addEventListener("keydown", this.onKey), this.name = this.applianceName, this.begin();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.removeEventListener("keydown", this.onKey);
	}
	async begin() {
		if (this.hass) {
			this.busy = !0;
			try {
				this.show(this.subentryId ? await at(this.hass, this.entryId, this.subentryId) : await it(this.hass, this.entryId));
			} catch (e) {
				this.error = H(this.language, "failed", { error: L(e) });
			} finally {
				this.busy = !1;
			}
		}
	}
	show(e) {
		if (e.type !== "form") {
			this.done = !0, this.close(e.type === "create_entry" || e.reason === "reconfigure_successful");
			return;
		}
		this.step = e;
		let t = e.description_placeholders?.adapter;
		t && (this.adapter = t);
		let n = {};
		for (let t of e.data_schema ?? []) n[t.name] = Ze(t);
		this.values = n, this.open = Object.keys(e.errors ?? {}).some((t) => (e.data_schema ?? []).some((e) => e.name === t && Qe(e))), this.updateComplete.then(() => this.renderRoot.querySelector("input, select, button.chip")?.focus());
	}
	async next() {
		if (!this.hass || !this.step) return;
		let e = this.step.data_schema ?? [];
		this.step.step_id === "user" && (this.name = String(this.values.name ?? ""), this.adapter = String(this.values.adapter ?? "")), this.busy = !0, this.error = "";
		try {
			this.show(await ot(this.hass, this.step.flow_id, et(e, this.values)));
		} catch (e) {
			this.error = H(this.language, "failed", { error: L(e) });
		} finally {
			this.busy = !1;
		}
	}
	async cancel() {
		if (this.step && !this.done && this.hass) try {
			await st(this.hass, this.step.flow_id);
		} catch {}
		this.close(!1);
	}
	close(e) {
		this.dispatchEvent(new CustomEvent("closed", {
			detail: { changed: e },
			bubbles: !0,
			composed: !0
		}));
	}
	get total() {
		return ut.has(this.adapter) ? 3 : 2;
	}
	label(e) {
		let t = `flow.field.${e}`, n = H(this.language, t, { adapter: H(this.language, `flow.option.adapter.${this.adapter}`) });
		return n === t ? e : n;
	}
	hint(e) {
		let t = `flow.hint.${e}`, n = H(this.language, t);
		return n === t ? null : n;
	}
	optionLabel(e, t) {
		let n = `flow.option.${e}.${t}`, r = H(this.language, n);
		return r === n ? t : r;
	}
	errorFor(e) {
		if (!e) return null;
		let t = `flow.error.${e}`, n = H(this.language, t);
		return n === t ? e : n;
	}
	render() {
		let e = this.language, t = this.step, n = t?.step_id, r = n === "reconfigure", i = $e(n), a = r || n === "entities" || n === "details" && !ut.has(this.adapter), o = t?.data_schema ?? [], s = o.filter((e) => !Qe(e)), c = o.filter((e) => Qe(e)), l = t?.errors ?? {};
		return O`
      <div class="scrim" @click=${() => this.cancel()}></div>
      <form
        class="box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="title"
        @submit=${(e) => {
			e.preventDefault(), this.next();
		}}
      >
        <div class="titles">
          ${t && !r ? O`<span class="muted small"
                >${H(e, "flow.step", {
			n: i,
			total: this.total
		})}</span
              >` : A}
          <h2 id="title">
            ${H(e, `flow.title.${n ?? "user"}`, { name: this.name })}
          </h2>
        </div>
        ${n === "entities" ? O`<div class="note">${H(e, "flow.entities_note")}</div>` : A}
        ${s.map((e) => this.field(e, l[e.name]))}
        ${c.length ? O`<details ?open=${this.open} @toggle=${(e) => this.open = e.target.open}>
              <summary>${H(e, "flow.advanced")}</summary>
              <div class="advanced">
                ${c.map((e) => this.field(e, l[e.name]))}
              </div>
            </details>` : A}
        ${l.base ? O`<div class="note bad">${this.errorFor(l.base)}</div>` : A}
        ${this.error ? O`<div class="note bad">${this.error}</div>` : A}
        <div class="actions">
          <button type="button" class="quiet" @click=${() => this.cancel()}>
            ${H(e, "flow.cancel")}
          </button>
          <button type="submit" class="main" ?disabled=${this.busy || !t}>
            ${H(e, r ? "flow.save" : a ? "flow.add" : "flow.next")}
          </button>
        </div>
      </form>
    `;
	}
	set(e, t) {
		this.values = {
			...this.values,
			[e]: t
		};
	}
	field(e, t) {
		let n = this.values[e.name], r = this.hint(e.name), i = this.errorFor(t), a = this.label(e.name), o = O`${r ? O`<span class="hint">${r}</span>` : A}${i ? O`<span class="field-error">${i}</span>` : A}`, s = Je(e);
		if (s === "choice") {
			let t = Ye(e);
			return t.length <= 4 ? O`<div class="field" role="group" aria-label=${a}>
          <span>${a}</span>
          <div class="chips">
            ${t.map((t) => O`<button
                type="button"
                class="chip ${t === n ? "on" : ""}"
                aria-pressed=${t === n ? "true" : "false"}
                @click=${() => this.set(e.name, t)}
              >
                ${this.optionLabel(e.name, t)}
              </button>`)}
          </div>
          ${o}
        </div>` : this.select(e, a, t.map((t) => ({
				id: t,
				name: this.optionLabel(e.name, t)
			})), o);
		}
		if (s === "device") {
			let t = e.selector?.device?.integration;
			return this.select(e, a, nt(this.hass, typeof t == "string" ? t : void 0, this.entryDomains), o);
		}
		if (s === "entity") return this.select(e, a, rt(this.hass, e.selector?.entity), o);
		let c = s === "number" ? Xe(e) : null;
		return O`<label class="field">
      <span>${a}</span>
      <span class="input-wrap">
        <input
          type=${s === "time" ? "time" : s === "number" ? "number" : "text"}
          .value=${s === "time" ? tt(n) : String(n ?? "")}
          ?required=${!!e.required && s !== "time"}
          @input=${(t) => this.set(e.name, t.target.value)}
        />${c ? O`<span class="unit">${c}</span>` : A}
      </span>
      ${o}
    </label>`;
	}
	select(e, t, n, r) {
		let i = String(this.values[e.name] ?? "");
		return O`<label class="field">
      <span>${t}</span>
      <select
        @change=${(t) => this.set(e.name, t.target.value)}
      >
        <option value="" ?selected=${i === ""}>
          ${e.required ? H(this.language, "flow.choose") : H(this.language, "flow.none")}
        </option>
        ${n.map((e) => O`<option value=${e.id} ?selected=${e.id === i}>${e.name}</option>`)}
      </select>
      ${r}
    </label>`;
	}
	static {
		this.styles = [U, o`
      :host {
        position: fixed;
        inset: 0;
        z-index: 10;
        display: grid;
        place-items: center;
        font-family: var(--z-font);
        color: var(--z-text);
        font-size: 15px;
      }
      .scrim {
        position: absolute;
        inset: 0;
        background: rgb(0 0 0 / 0.4);
      }
      .box {
        position: relative;
        width: min(560px, calc(100vw - 24px));
        max-height: calc(100vh - 24px);
        overflow: auto;
        box-sizing: border-box;
        background: var(--z-card);
        border-radius: 16px;
        padding: 24px;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      .titles {
        display: grid;
        gap: 4px;
      }
      h2 {
        margin: 0;
        font: 600 20px var(--z-font-head);
      }
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
      }
      .field {
        display: grid;
        gap: 6px;
        font-size: 13px;
        color: var(--z-muted);
      }
      .hint {
        font-size: 12px;
      }
      .field-error {
        font-size: 13px;
        color: var(--z-bad-text);
      }
      input,
      select {
        min-height: 44px;
        width: 100%;
        box-sizing: border-box;
        padding: 0 12px;
        border: 1px solid var(--z-border);
        border-radius: 10px;
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        font-size: 16px;
        color-scheme: light;
      }
      :host([dark]) input,
      :host([dark]) select {
        color-scheme: dark;
      }
      .input-wrap {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--z-text);
      }
      .unit {
        color: var(--z-muted);
        font-size: 14px;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .chip {
        min-height: 44px;
        padding: 0 14px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        cursor: pointer;
      }
      .chip.on {
        border: 2px solid var(--z-accent);
        background: var(--z-info-bg);
        color: var(--z-info-text);
        font-weight: 600;
      }
      details {
        border-top: 1px solid var(--z-border);
        padding-top: 12px;
      }
      summary {
        cursor: pointer;
        font-weight: 600;
        min-height: 32px;
      }
      .advanced {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 12px;
        padding-top: 12px;
      }
      .note {
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-info-bg);
        color: var(--z-info-text);
        font-size: 14px;
      }
      .note.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: auto;
      }
      .actions button {
        min-height: 44px;
        padding: 0 18px;
        border-radius: 10px;
        border: 0;
        font: inherit;
        cursor: pointer;
      }
      button.quiet {
        background: none;
        color: var(--z-text);
      }
      button.main {
        background: var(--z-accent);
        color: var(--z-on-accent);
        font-weight: 600;
      }
      button:disabled {
        opacity: 0.6;
        cursor: default;
      }
    `];
	}
};
W([F({ attribute: !1 })], q.prototype, "hass", void 0), W([F({ attribute: !1 })], q.prototype, "language", void 0), W([F({ attribute: !1 })], q.prototype, "entryId", void 0), W([F({ attribute: !1 })], q.prototype, "subentryId", void 0), W([F({ attribute: !1 })], q.prototype, "applianceName", void 0), W([F({ attribute: !1 })], q.prototype, "entryDomains", void 0), W([F({
	type: Boolean,
	reflect: !0
})], q.prototype, "dark", void 0), W([I()], q.prototype, "step", void 0), W([I()], q.prototype, "values", void 0), W([I()], q.prototype, "busy", void 0), W([I()], q.prototype, "error", void 0), W([I()], q.prototype, "open", void 0), q = W([R("zephyr-control-flow-dialog")], q);
// src/settings.ts
var dt = O`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>`, ft = "control-changed", J = class extends P {
	constructor(...e) {
		super(...e), this.language = "en", this.data = null, this.controlVersion = null, this.dark = !1, this.adding = !1, this.entryId = null, this.domains = {}, this.dialog = null, this.asking = null, this.error = "";
	}
	connectedCallback() {
		super.connectedCallback(), this.load();
	}
	updated(e) {
		e.has("adding") && this.adding && this.openAdd();
	}
	async load() {
		if (this.hass?.callWS && this.hass.user?.is_admin) try {
			let e = await lt(this.hass);
			this.entryId = e.controlEntryId, this.domains = e.domains, this.adding && this.openAdd();
		} catch (e) {
			this.error = H(this.language, "failed", { error: L(e) });
		}
	}
	openAdd() {
		this.entryId && (this.dialog = {
			subentryId: "",
			name: ""
		});
	}
	changed() {
		this.dispatchEvent(new CustomEvent(ft, {
			bubbles: !0,
			composed: !0
		}));
	}
	async removeOne(e) {
		if (this.hass && this.entryId) {
			this.error = "";
			try {
				await ct(this.hass, this.entryId, e.id), this.changed();
			} catch (e) {
				this.error = H(this.language, "failed", { error: L(e) });
			} finally {
				this.asking = null;
			}
		}
	}
	render() {
		let e = this.language, t = !!this.hass?.user?.is_admin, n = this.data?.appliances ?? [], r = this.data?.link;
		return O`
      <section class="card">
        <div class="head">
          <h2>${H(e, "settings.appliances")}</h2>
          ${t ? O`<button class="main" ?disabled=${!this.entryId} @click=${this.openAdd}>
                ${dt}${H(e, "settings.add")}
              </button>` : A}
        </div>
        ${t ? A : O`<div class="muted">${H(e, "settings.admin_only")}</div>`}
        ${n.map((n) => this.row(e, n, t))}
        ${this.error ? O`<div class="note bad">${this.error}</div>` : A}
      </section>
      <section class="card">
        <h2>${H(e, "settings.link")}</h2>
        <div class="facts">
          <div class="fact">
            <span class="muted small">${H(e, "settings.link_state")}</span>
            <span
              >${r?.state === "ok" ? H(e, "settings.link_ok") : r ? H(e, `link.${r.state}`) : "—"}</span
            >
          </div>
          <div class="fact">
            <span class="muted small">${H(e, "settings.zephyr")}</span>
            <span>${r?.zephyr_version ?? "—"}</span>
          </div>
          <div class="fact">
            <span class="muted small">${H(e, "settings.control")}</span>
            <span>${this.controlVersion ?? "—"}</span>
          </div>
        </div>
      </section>
      ${this.dialog && this.entryId ? O`<zephyr-control-flow-dialog
            .hass=${this.hass}
            .language=${e}
            .entryId=${this.entryId}
            .subentryId=${this.dialog.subentryId}
            .applianceName=${this.dialog.name}
            .entryDomains=${this.domains}
            ?dark=${this.dark}
            @closed=${(e) => {
			this.dialog = null, e.detail?.changed && this.changed(), this.dispatchEvent(new CustomEvent("dialog-closed", {
				bubbles: !0,
				composed: !0
			}));
		}}
          ></zephyr-control-flow-dialog>` : A}
    `;
	}
	row(e, t, n) {
		let r = [H(e, `kind.${t.kind}`)];
		t.done_by && r.push(H(e, "settings.ready_by", { time: t.done_by }));
		let i = this.asking === t.id;
		return O`<div class="row">
      <div class="what">
        <span class="name"
          >${t.name}
          ${t.mode === "shadow" ? O`<span class="chip warn">${H(e, "settings.shadow")}</span>` : A}</span
        >
        <span class="muted small">${r.join(" · ")}</span>
      </div>
      ${n && !i ? O`<button @click=${() => this.dialog = {
			subentryId: t.id,
			name: t.name
		}}>
              ${H(e, "settings.change")}
            </button>
            <button class="quiet" @click=${() => this.asking = t.id}>
              ${H(e, "settings.remove")}
            </button>` : A}
      ${i ? O`<div class="ask">
            <span>${H(e, "settings.remove_ask", { name: t.name })}</span>
            <button @click=${() => this.asking = null}>${H(e, "settings.remove_no")}</button>
            <button class="danger" @click=${() => this.removeOne(t)}>
              ${H(e, "settings.remove_yes")}
            </button>
          </div>` : A}
    </div>`;
	}
	static {
		this.styles = [U, o`
      :host {
        display: grid;
        gap: 16px;
      }
      .card {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 16px 18px;
        display: grid;
        gap: 8px;
      }
      .head {
        display: flex;
        align-items: center;
        gap: 12px;
        padding-bottom: 6px;
      }
      h2 {
        margin: 0;
        flex: 1;
        font-size: 17px;
        font-weight: 600;
      }
      .row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px 12px;
        padding: 12px 0;
        border-top: 1px solid var(--z-border);
      }
      .what {
        flex: 1;
        min-width: 200px;
        display: grid;
        gap: 2px;
      }
      .name {
        font-weight: 600;
      }
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
      }
      .chip {
        margin-left: 6px;
        padding: 2px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 500;
      }
      .chip.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .ask {
        flex-basis: 100%;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
        font-size: 14px;
      }
      .ask span {
        flex: 1;
        min-width: 200px;
      }
      .facts {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 32px;
        font-size: 14px;
      }
      .fact {
        display: grid;
        gap: 2px;
      }
      button {
        min-height: 44px;
        padding: 0 18px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      button.main {
        border: 0;
        background: var(--z-accent);
        color: var(--z-on-accent);
        font-weight: 600;
      }
      button.quiet {
        border: 0;
        background: none;
        color: var(--z-bad-text);
      }
      button.danger {
        border: 0;
        background: var(--z-bad-text);
        color: var(--z-card);
        font-weight: 600;
      }
      button:disabled {
        opacity: 0.6;
        cursor: default;
      }
      .note.bad {
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
        font-size: 14px;
      }
    `];
	}
};
W([F({ attribute: !1 })], J.prototype, "hass", void 0), W([F({ attribute: !1 })], J.prototype, "language", void 0), W([F({ attribute: !1 })], J.prototype, "data", void 0), W([F({ attribute: !1 })], J.prototype, "controlVersion", void 0), W([F({
	type: Boolean,
	reflect: !0
})], J.prototype, "dark", void 0), W([F({ type: Boolean })], J.prototype, "adding", void 0), W([I()], J.prototype, "entryId", void 0), W([I()], J.prototype, "domains", void 0), W([I()], J.prototype, "dialog", void 0), W([I()], J.prototype, "asking", void 0), W([I()], J.prototype, "error", void 0), J = W([R("zephyr-control-settings")], J);
// src/charger-control.ts
var pt = "zephyr_control";
function mt(e, t) {
	for (let n of Object.values(e.entities ?? {})) if (n.platform === pt && n.translation_key === t) return n.entity_id;
	return null;
}
async function ht(e, t, n) {
	try {
		await e.callWS(t);
	} catch (e) {
		if (Re(e) !== "unknown_command") throw e;
		await n();
	}
}
function gt(e, t, n) {
	return ht(e, {
		type: `${pt}/charger_mode`,
		charger_id: t,
		mode: n
	}, async () => {
		let t = mt(e, "charge_mode");
		if (!t) throw Error("charge_mode");
		await e.callService("select", "select_option", {
			entity_id: t,
			option: n
		});
	});
}
function _t(e, t, n, r, i) {
	let a = {
		type: `${pt}/charger_goal`,
		charger_id: t
	};
	return n && (a.ready_by = n), r !== null && (a.goal = r), ht(e, a, async () => {
		if (n) {
			let t = mt(e, "ready_by");
			if (!t) throw Error("ready_by");
			await e.callService("time", "set_value", {
				entity_id: t,
				time: `${n}:00`
			});
		}
		if (r !== null) {
			let t = mt(e, i === "%" ? "goal_soc" : "goal_kwh");
			if (!t) throw Error("goal");
			await e.callService("number", "set_value", {
				entity_id: t,
				value: r
			});
		}
	});
}
// src/charger-rules.ts
var vt = [
	"plan",
	"now",
	"solar",
	"off"
];
function yt(e) {
	switch (e.state) {
		case "charging":
		case "done": return e.mode === "solar" && e.state === "charging" ? "info" : "good";
		case "connected": return "info";
		case "blocked": return "bad";
		default: return "neutral";
	}
}
function bt(e) {
	return e.mode === "solar" && (e.state === "charging" || e.state === "connected") ? "charger.state.solar" : `charger.state.${e.state}`;
}
var xt = {
	grid_limit: "warn",
	no_headroom: "warn",
	other_captain: "warn",
	charger_smart_mode: "info",
	evcc_found: "info",
	plan_failed: "bad"
};
function St(e) {
	let t = [], n = e.reason?.split(":")[0].trim();
	return n && n in xt && t.push({
		key: `charger.reason.${n}`,
		tone: xt[n]
	}), e.continuous && e.state !== "idle" && t.push({
		key: "charger.continuous",
		tone: "info"
	}), e.reachable === !1 && e.state !== "idle" && e.mode === "plan" && t.push({
		key: "charger.unreachable",
		tone: "bad"
	}), t;
}
function Ct(e) {
	if (e.charged_kwh === null || e.remaining_kwh === null) return null;
	let t = e.charged_kwh + e.remaining_kwh;
	return t <= 0 ? e.charged_kwh > 0 ? 100 : null : Math.round(100 * e.charged_kwh / t);
}
function wt(e, t) {
	return e == null ? null : `${new Intl.NumberFormat(t, {
		minimumFractionDigits: 1,
		maximumFractionDigits: 1
	}).format(e / 1e3)} kW`;
}
function Y(e, t) {
	return e == null ? null : `${new Intl.NumberFormat(t, { maximumFractionDigits: 1 }).format(e)} kWh`;
}
function Tt(e, t, n) {
	let r = Date.parse(e), i = Date.parse(t);
	if (Number.isNaN(r) || Number.isNaN(i) || i <= r) return [];
	let a = (e) => Math.min(1, Math.max(0, (e - r) / (i - r))), o = [];
	for (let e of n) {
		let t = Date.parse(e.start), n = Date.parse(e.end);
		Number.isNaN(t) || Number.isNaN(n) || n <= r || t >= i || o.push({
			from: a(t),
			to: a(n)
		});
	}
	return o;
}
function Et(e, t, n) {
	if (!n) return null;
	let r = Date.parse(e), i = Date.parse(t), a = Date.parse(n);
	return [
		r,
		i,
		a
	].some(Number.isNaN) || a < r || a > i ? null : (a - r) / (i - r);
}
function Dt(e) {
	if (!e) return null;
	let t = new Date(e);
	return Number.isNaN(t.getTime()) ? null : `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
}
// src/charger-dialog.ts
var X = class extends P {
	constructor(...e) {
		super(...e), this.language = "en", this.charger = null, this.dark = !1, this.readyBy = "", this.goal = "", this.busy = !1, this.error = "", this.onKey = (e) => {
			e.key === "Escape" && this.close();
		};
	}
	connectedCallback() {
		super.connectedCallback(), this.readyBy = Dt(this.charger?.ready_by ?? null) ?? this.charger?.default_ready_by ?? "", this.goal = this.charger?.goal == null ? "" : String(this.charger.goal), this.addEventListener("keydown", this.onKey);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.removeEventListener("keydown", this.onKey);
	}
	firstUpdated() {
		this.renderRoot.querySelector("input")?.focus();
	}
	close() {
		this.dispatchEvent(new CustomEvent("closed", {
			bubbles: !0,
			composed: !0
		}));
	}
	async save() {
		let e = this.charger;
		if (!this.hass || !e) return;
		let t = Dt(e.ready_by), n = this.goal === "" ? null : Number(this.goal);
		this.busy = !0, this.error = "";
		try {
			await _t(this.hass, e.id, this.readyBy && this.readyBy !== t ? this.readyBy : null, n !== null && !Number.isNaN(n) && n !== e.goal ? n : null, e.goal_unit), this.close();
		} catch (e) {
			this.error = H(this.language, "failed", { error: L(e) });
		} finally {
			this.busy = !1;
		}
	}
	render() {
		let e = this.language, t = this.charger?.goal_unit === "%";
		return O`
      <div class="scrim" @click=${this.close}></div>
      <form
        class="box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="title"
        @submit=${(e) => {
			e.preventDefault(), this.save();
		}}
      >
        <h2 id="title">${H(e, "charger.dialog.title")}</h2>
        <div class="two">
          <label
            >${H(e, "charger.dialog.ready_by")}
            <input
              type="time"
              .value=${this.readyBy}
              @input=${(e) => this.readyBy = e.target.value}
          /></label>
          <label
            >${H(e, t ? "charger.dialog.goal_soc" : "charger.dialog.goal_kwh")}
            <span class="with-unit"
              ><input
                type="number"
                min=${t ? 10 : 1}
                max=${t ? 100 : 150}
                step=${t ? 5 : 1}
                .value=${this.goal}
                @input=${(e) => this.goal = e.target.value}
              /><span class="unit">${t ? "%" : "kWh"}</span></span
            >
          </label>
        </div>
        ${t ? A : O`<div class="quick">
              ${[
			10,
			20,
			40
		].map((e) => O`<button
                  type="button"
                  class="chip ${String(e) === this.goal ? "on" : ""}"
                  @click=${() => this.goal = String(e)}
                >
                  +${e} kWh
                </button>`)}
            </div>`}
        <div class="info">${H(e, "charger.dialog.replan")}</div>
        ${this.error ? O`<div class="note bad">${this.error}</div>` : A}
        <div class="actions">
          <button type="button" class="quiet" @click=${this.close}>
            ${H(e, "charger.dialog.cancel")}
          </button>
          <button type="submit" class="main" ?disabled=${this.busy}>
            ${H(e, "charger.dialog.save")}
          </button>
        </div>
      </form>
    `;
	}
	static {
		this.styles = [U, o`
      :host {
        position: fixed;
        inset: 0;
        z-index: 10;
        display: grid;
        place-items: center;
        font-family: var(--z-font);
        color: var(--z-text);
        font-size: 15px;
      }
      .scrim {
        position: absolute;
        inset: 0;
        background: rgb(0 0 0 / 0.4);
      }
      .box {
        position: relative;
        width: min(520px, calc(100vw - 24px));
        box-sizing: border-box;
        background: var(--z-card);
        border-radius: 16px;
        padding: 24px;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      h2 {
        margin: 0;
        font: 600 20px var(--z-font-head);
      }
      .two {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      label {
        display: grid;
        gap: 6px;
        font-size: 13px;
        color: var(--z-muted);
      }
      input {
        min-height: 44px;
        width: 100%;
        box-sizing: border-box;
        padding: 0 12px;
        border: 1px solid var(--z-border);
        border-radius: 10px;
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        font-size: 16px;
        color-scheme: light;
      }
      :host([dark]) input {
        color-scheme: dark;
      }
      .with-unit {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .unit {
        color: var(--z-muted);
        font-size: 14px;
      }
      .quick {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .chip {
        min-height: 40px;
        padding: 0 14px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        cursor: pointer;
      }
      .chip.on {
        border: 2px solid var(--z-accent);
        background: var(--z-info-bg);
        color: var(--z-info-text);
        font-weight: 600;
      }
      .info {
        padding: 12px 14px;
        border-radius: 10px;
        background: var(--z-bg);
        color: var(--z-muted);
        font-size: 14px;
      }
      .note.bad {
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
        font-size: 14px;
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      .actions button {
        min-height: 44px;
        padding: 0 18px;
        border-radius: 10px;
        border: 0;
        font: inherit;
        cursor: pointer;
      }
      button.quiet {
        background: none;
        color: var(--z-text);
      }
      button.main {
        background: var(--z-accent);
        color: var(--z-on-accent);
        font-weight: 600;
      }
      button:disabled {
        opacity: 0.6;
        cursor: default;
      }
    `];
	}
};
W([F({ attribute: !1 })], X.prototype, "hass", void 0), W([F({ attribute: !1 })], X.prototype, "language", void 0), W([F({ attribute: !1 })], X.prototype, "charger", void 0), W([F({
	type: Boolean,
	reflect: !0
})], X.prototype, "dark", void 0), W([I()], X.prototype, "readyBy", void 0), W([I()], X.prototype, "goal", void 0), W([I()], X.prototype, "busy", void 0), W([I()], X.prototype, "error", void 0), X = W([R("zephyr-control-charger-dialog")], X);
// src/charger.ts
var Ot = O`<svg class="icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4" y="3" width="11" height="18" rx="2" /><path d="M7 7h5" /><path d="M10.5 10 8 14h3l-2 4" /><path d="M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-2-2" /></svg>`, Z = class extends P {
	constructor(...e) {
		super(...e), this.language = "en", this.data = null, this.charger = null, this.dark = !1, this.busy = !1, this.error = "", this.adjusting = !1, this.chosen = null;
	}
	get locale() {
		return this.hass?.locale?.language ?? this.hass?.language ?? this.language;
	}
	willUpdate(e) {
		e.has("charger") && this.chosen && this.charger?.mode === this.chosen && (this.chosen = null);
	}
	async mode(e) {
		if (this.hass && this.charger) {
			this.busy = !0, this.error = "", this.chosen = e;
			try {
				await gt(this.hass, this.charger.id, e);
			} catch (e) {
				this.chosen = null, this.error = H(this.language, "failed", { error: L(e) });
			} finally {
				this.busy = !1;
			}
		}
	}
	render() {
		let e = this.charger, t = this.data;
		if (!e || !t) return O``;
		let n = this.language, r = this.locale, i = e.state !== "idle", a = i ? e.connected_at ? H(n, "charger.connected_at", { time: z(e.connected_at, r) ?? "" }) : null : e.last_session?.energy_kwh == null ? null : H(n, "charger.last_session", {
			energy: Y(e.last_session.energy_kwh, r) ?? "",
			time: z(e.last_session.finished_at ?? null, r) ?? ""
		}), o = e.state === "blocked" ? this.chosen : this.chosen ?? e.mode, s = wt(e.power_w, r), c = Ct(e), l = Tt(t.now, t.horizon_end, e.blocks), u = Et(t.now, t.horizon_end, e.ready_by), d = Dt(e.ready_by) ?? e.default_ready_by ?? null;
		return O`
      <section class="card">
        <div class="head">
          ${Ot}
          <div class="title">
            <h2>${e.name}</h2>
            ${a ? O`<span class="muted small">${a}</span>` : A}
          </div>
          <span class="chip ${yt(e)}">${H(n, bt(e))}</span>
        </div>
        ${St(e).filter((e) => e.key === "charger.reason.other_captain").map((t) => this.note(t.key, t.tone, e, d))}
        ${i && s ? O`<div class="power">
              <span class="big">${s}</span>
              <span class="muted"
                >${e.mode === "solar" ? H(n, "charger.solar_surplus") : e.target_w && e.state !== "blocked" ? H(n, "charger.of_planned", { power: wt(e.target_w, r) ?? "" }) : H(n, "charger.now")}</span
              >
            </div>` : A}
        ${i ? A : O`<span class="muted small">${H(n, "charger.on_connect")}</span>`}
        <div class="modes" role="group" aria-label=${H(n, "charger.modes")}>
          ${vt.map((e) => O`<button
              class="mode ${e === o ? "on" : ""}"
              aria-pressed=${e === o ? "true" : "false"}
              ?disabled=${this.busy}
              @click=${() => this.mode(e)}
            >
              ${H(n, `charger.mode.${e}`)}
            </button>`)}
        </div>
        ${i && (e.mode === "plan" || e.mode === "solar") ? O`<div class="session">
              <span
                >${d ? O`<b>${H(n, "charger.ready_by", { time: d })}</b>` : A}${d && e.goal !== null ? " · " : ""}${e.goal === null ? A : O`<b>${e.goal_unit === "%" ? H(n, "charger.goal_soc", { n: e.goal }) : H(n, "charger.goal_kwh", { n: e.goal })}</b>`}</span
              >
              <button class="small-btn" @click=${() => this.adjusting = !0}>
                ${H(n, "charger.adjust")}
              </button>
            </div>` : A}
        ${i ? A : O`<span class="muted small"
              >${d ? H(n, "charger.connect_hint", { time: d }) : H(n, "charger.connect_hint_plain")}</span
            >`}
        ${St(e).filter((e) => e.key !== "charger.reason.other_captain").map((t) => this.note(t.key, t.tone, e, d))}
        ${i && c !== null ? O`<div class="progress">
              <div class="progress-text">
                <span
                  >${H(n, "charger.charged_of", {
			charged: Y(e.charged_kwh, r) ?? "",
			total: Y((e.charged_kwh ?? 0) + (e.remaining_kwh ?? 0), r) ?? ""
		})}</span
                ><span class="muted">${c}%</span>
              </div>
              <div class="track"><div class="fill" style="width:${c}%"></div></div>
            </div>` : A}
        ${i ? this.stats(e) : A}
        ${l.length || i && u !== null ? O`<div class="bar-wrap" aria-hidden="true">
              <div class="bar">
                ${l.map((t) => O`<div
                      class="span ${e.mode === "solar" ? "solar" : ""}"
                      style="left:${t.from * 100}%;width:${Math.max(.8, (t.to - t.from) * 100)}%"
                    ></div>`)}
                <div class="mark now"></div>
                ${u === null ? A : O`<div class="mark goal" style="left:${u * 100}%"></div>`}
              </div>
              <div class="ticks">${this.ticks(t)}</div>
              <div class="legend muted">
                <span><i class="swatch ${e.mode === "solar" ? "solar" : ""}"></i>${H(n, e.mode === "solar" ? "charger.legend_solar" : "charger.legend_plan")}</span>
                ${u === null ? A : O`<span><i class="goal-line"></i>${H(n, "charger.legend_ready")}</span>`}
              </div>
            </div>` : A}
        ${this.error ? O`<div class="note bad">${this.error}</div>` : A}
      </section>
      ${this.adjusting ? O`<zephyr-control-charger-dialog
            .hass=${this.hass}
            .language=${n}
            .charger=${e}
            ?dark=${this.dark}
            @closed=${() => this.adjusting = !1}
          ></zephyr-control-charger-dialog>` : A}
    `;
	}
	note(e, t, n, r) {
		let i = n.goal === null ? "" : n.goal_unit === "%" ? `${n.goal}%` : Y(n.goal, this.locale) ?? "";
		return O`<div class="note ${t}">
      ${H(this.language, e, {
			goal: i,
			time: r ?? ""
		})}
    </div>`;
	}
	stats(e) {
		let t = this.language, n = this.locale, r = [], i = (e, t) => {
			t && r.push(O`<div class="stat"><span class="muted small">${e}</span><span class="value">${t}</span></div>`);
		};
		return i(H(t, "charger.remaining"), Y(e.remaining_kwh, n)), e.mode === "plan" && (i(H(t, "charger.planned"), Y(e.planned_kwh, n)), i(H(t, "charger.cost"), e.cost_eur === null ? null : V(e.cost_eur, n)), e.reachable !== null && i(H(t, "charger.on_time"), H(t, e.reachable ? "charger.yes" : "charger.no"))), r.length ? O`<div class="stats">${r}</div>` : A;
	}
	ticks(e) {
		let t = Date.parse(e.now), n = Date.parse(e.horizon_end), r = [O`<span style="left:0">${H(this.language, "label.now")}</span>`], i = new Date(t);
		i.setMinutes(0, 0, 0), i.setHours(Math.ceil((i.getHours() + 1) / 6) * 6);
		for (let e = i.getTime(); e < n; e += 216e5) {
			let i = (e - t) / (n - t);
			i > .08 && i < .86 && r.push(O`<span class="mid" style="left:${i * 100}%">${B(e, this.locale)}</span>`);
		}
		return r.push(O`<span style="right:0">${B(n, this.locale)}</span>`), r;
	}
	static {
		this.styles = [U, o`
      :host {
        display: block;
      }
      .card {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 16px 18px;
        display: grid;
        gap: 14px;
      }
      .head {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .icon {
        color: var(--z-muted);
        flex: none;
      }
      .title {
        flex: 1;
        display: grid;
        gap: 2px;
        min-width: 0;
      }
      h2 {
        margin: 0;
        font-size: 17px;
        font-weight: 600;
      }
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
      }
      .chip {
        padding: 4px 12px;
        border-radius: 999px;
        background: var(--z-track);
        font-size: 13px;
        font-weight: 500;
        white-space: nowrap;
      }
      .chip.good {
        background: var(--z-good-bg);
        color: var(--z-good-text);
      }
      .chip.info {
        background: var(--z-info-bg);
        color: var(--z-info-text);
      }
      .chip.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .chip.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
      .power {
        display: flex;
        align-items: baseline;
        flex-wrap: wrap;
        gap: 4px 10px;
      }
      .big {
        font: 600 34px var(--z-font-head);
      }
      .modes {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
      }
      .mode {
        min-height: 44px;
        padding: 0 10px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        cursor: pointer;
      }
      .mode.on {
        border: 2px solid var(--z-accent);
        background: var(--z-info-bg);
        color: var(--z-info-text);
        font-weight: 600;
      }
      .mode:disabled {
        cursor: default;
      }
      .session {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 16px;
        padding: 12px 14px;
        border-radius: 10px;
        background: var(--z-bg);
      }
      .small-btn {
        margin-left: auto;
        min-height: 40px;
        padding: 0 14px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        cursor: pointer;
      }
      .note {
        padding: 10px 12px;
        border-radius: 10px;
        font-size: 14px;
      }
      .note.info {
        background: var(--z-info-bg);
        color: var(--z-info-text);
      }
      .note.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .note.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
      .progress {
        display: grid;
        gap: 6px;
      }
      .progress-text {
        display: flex;
        justify-content: space-between;
        font-size: 14px;
      }
      .track {
        height: 8px;
        border-radius: 4px;
        background: var(--z-track);
      }
      .fill {
        height: 8px;
        border-radius: 4px;
        background: var(--z-ok);
      }
      .stats {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 32px;
      }
      .stat {
        display: grid;
        gap: 2px;
      }
      .value {
        font-size: 18px;
        font-weight: 600;
      }
      .bar-wrap {
        display: grid;
        gap: 4px;
      }
      .bar {
        position: relative;
        height: 14px;
        border-radius: 7px;
        background: var(--z-track);
      }
      .span {
        position: absolute;
        top: 0;
        bottom: 0;
        border-radius: 7px;
        background: var(--z-accent);
      }
      .span.solar {
        background: var(--z-solar);
      }
      .mark {
        position: absolute;
        top: -3px;
        bottom: -3px;
        width: 2px;
      }
      .mark.now {
        left: 0;
        background: var(--z-text);
      }
      .mark.goal {
        background: var(--z-goal);
      }
      .ticks {
        position: relative;
        height: 16px;
        color: var(--z-muted);
        font-size: 12px;
      }
      .ticks span {
        position: absolute;
        white-space: nowrap;
      }
      .ticks .mid {
        transform: translateX(-50%);
      }
      .legend {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        font-size: 12px;
      }
      .legend span {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .swatch {
        width: 12px;
        height: 8px;
        border-radius: 4px;
        background: var(--z-accent);
      }
      .swatch.solar {
        background: var(--z-solar);
      }
      .goal-line {
        width: 2px;
        height: 12px;
        background: var(--z-goal);
      }
      @media (max-width: 600px) {
        .card {
          padding: 14px;
        }
        .modes {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .big {
          font-size: 28px;
        }
      }
    `];
	}
};
W([F({ attribute: !1 })], Z.prototype, "hass", void 0), W([F({ attribute: !1 })], Z.prototype, "language", void 0), W([F({ attribute: !1 })], Z.prototype, "data", void 0), W([F({ attribute: !1 })], Z.prototype, "charger", void 0), W([F({
	type: Boolean,
	reflect: !0
})], Z.prototype, "dark", void 0), W([I()], Z.prototype, "busy", void 0), W([I()], Z.prototype, "error", void 0), W([I()], Z.prototype, "adjusting", void 0), W([I()], Z.prototype, "chosen", void 0), Z = W([R("zephyr-control-charger")], Z);
// src/logo.ts
var kt = "M7.49 20.82C7.49 20.80 8.19 19.78 8.72 19.03C9.95 17.30 11.04 15.73 11.20 15.46C11.22 15.42 11.16 15.41 10.83 15.43C9.35 15.51 8.52 15.56 8.36 15.56L8.18 15.56L8.30 15.41C8.41 15.27 8.92 14.62 10.90 12.10L11.51 11.31L12.59 10.73C14.08 9.94 15.54 9.18 15.58 9.18C15.62 9.18 14.06 11.25 12.81 12.85L12.24 13.59L13.96 13.60L15.69 13.62L14.68 14.58C11.88 17.25 7.47 21.07 7.49 20.82ZM20.20 20.70C19.98 20.62 19.80 20.48 19.70 20.32L19.61 20.16L17.30 20.16L14.99 20.16L14.90 20.05C14.77 19.91 14.78 19.76 14.91 19.63L15.01 19.53L17.31 19.53L19.62 19.53L19.69 19.40C19.99 18.81 20.88 18.78 21.20 19.35L21.31 19.53L22.09 19.53L22.86 19.53L22.95 19.62C23.07 19.74 23.07 19.94 22.94 20.07L22.85 20.16L22.08 20.16L21.31 20.16L21.24 20.28C21.05 20.64 20.57 20.83 20.20 20.70ZM17.01 18.71C16.81 18.65 16.63 18.51 16.51 18.31L16.40 18.14L15.65 18.14C14.91 18.14 14.91 18.14 14.82 18.05C14.66 17.89 14.67 17.66 14.85 17.53C14.94 17.46 15.01 17.46 15.69 17.45L16.43 17.43L16.52 17.28C16.78 16.88 17.32 16.75 17.76 16.98C17.91 17.06 18.10 17.25 18.14 17.37C18.16 17.44 18.18 17.44 20.51 17.45L22.87 17.46L22.97 17.57C23.11 17.73 23.11 17.90 22.97 18.03L22.87 18.14L20.53 18.14L18.20 18.14L18.15 18.24C18.00 18.61 17.44 18.85 17.01 18.71ZM20.17 16.59C19.90 16.49 19.62 16.23 19.62 16.09C19.62 16.05 19.09 16.04 17.35 16.04C15.86 16.04 15.06 16.03 15.01 16.01C14.79 15.89 14.80 15.49 15.03 15.39C15.10 15.36 15.70 15.35 17.35 15.35L19.57 15.35L19.69 15.16C19.88 14.87 20.08 14.77 20.45 14.77C20.82 14.77 21.03 14.87 21.22 15.16L21.33 15.33L22.10 15.35L22.87 15.36L22.95 15.46C23.07 15.61 23.07 15.81 22.93 15.94L22.83 16.04L22.08 16.04L21.34 16.04L21.24 16.20C21.02 16.55 20.55 16.72 20.17 16.59ZM5.90 13.92C5.38 13.87 4.80 13.71 4.34 13.48C4.07 13.34 3.72 13.14 3.72 13.11C3.72 13.10 3.87 13.12 4.06 13.14C4.60 13.22 5.80 13.18 6.44 13.07C7.36 12.91 8.45 12.58 9.32 12.21C9.54 12.11 9.74 12.04 9.75 12.05C9.79 12.10 8.86 12.96 8.55 13.17C7.69 13.76 6.84 14.00 5.90 13.92ZM18.42 13.02C17.04 12.82 16.00 11.89 15.90 10.77C15.80 9.59 16.92 8.55 18.05 8.78L18.16 8.80L17.93 9.04C17.54 9.44 17.39 9.91 17.50 10.33C17.82 11.48 19.41 11.67 20.46 10.68C21.05 10.12 21.34 9.44 21.34 8.57C21.34 6.10 18.67 4.51 15.79 5.26C14.97 5.47 14.36 5.78 11.91 7.23C10.57 8.02 9.70 8.47 8.79 8.84C6.40 9.82 4.06 9.89 2.43 9.05C2.08 8.87 1.66 8.59 1.63 8.52C1.62 8.49 1.63 8.48 1.66 8.49C1.76 8.56 2.53 8.76 2.99 8.84C5.22 9.24 7.42 8.83 9.49 7.64C10.26 7.20 10.97 6.70 12.05 5.83C14.38 3.96 15.79 3.34 17.68 3.34C20.68 3.35 22.82 5.41 22.92 8.39C23.00 10.89 21.23 12.97 18.97 13.03C18.72 13.03 18.47 13.03 18.42 13.02ZM4.64 12.24C3.78 12.15 2.85 11.89 2.10 11.51C1.65 11.29 1.04 10.90 1.08 10.86C1.09 10.85 1.22 10.88 1.38 10.92C3.11 11.36 5.30 11.19 7.55 10.44C8.91 9.99 9.99 9.49 12.63 8.11C15.63 6.53 17.13 6.13 18.56 6.55C19.86 6.92 20.62 8.03 20.33 9.12C20.22 9.57 19.80 10.06 19.46 10.17C19.39 10.19 19.39 10.18 19.48 9.99C19.92 9.11 19.36 8.17 18.22 7.86C17.90 7.78 17.03 7.78 16.62 7.86C15.57 8.09 14.35 8.64 11.81 10.03C8.25 11.98 6.71 12.45 4.64 12.24Z", At = 6e4, jt = 2e3, Mt = 1e4, Nt = [1e3, 4e3];
function Pt(e) {
	return O`<svg
    class="icon"
    width="28"
    height="28"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    aria-hidden="true"
  >
    <rect x="4" y="3" width="16" height="18" rx="2" />
    ${e === "dishwasher" ? ve`<path d="M4 8h16"/><circle cx="8" cy="5.5" r="0.6"/><path d="M8 13h8M8 16h8"/>` : e === "dryer" ? ve`<circle cx="12" cy="13" r="5"/><path d="M9.5 13a2.5 2.5 0 0 1 5 0"/>` : ve`<circle cx="12" cy="13" r="5"/><circle cx="8" cy="5.5" r="0.6"/>`}
  </svg>`;
}
var Ft = O`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></svg>`, It = O`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>`;
function Q(e, t, n = !1) {
	return O`<div class="stat">
    <span class="muted small">${e}</span
    ><span class="value ${n ? "muted" : ""}">${t}</span>
  </div>`;
}
var $ = class extends P {
	constructor(...e) {
		super(...e), this.narrow = !1, this.data = null, this.status = "loading", this.busy = "", this.error = null, this.planning = null, this.tab = "appliances", this.adding = !1, this.subscribing = !1, this.since = null, this.onChanged = () => {
			for (let e of Nt) window.setTimeout(() => void this.resubscribe(), e);
		};
	}
	get language() {
		return We(this.hass?.locale?.language ?? this.hass?.language);
	}
	get locale() {
		return this.hass?.locale?.language ?? this.hass?.language ?? "en";
	}
	connectedCallback() {
		super.connectedCallback(), this.addEventListener(ft, this.onChanged), this.hass && this.subscribe();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.removeEventListener(ft, this.onChanged), window.clearTimeout(this.retry), this.unsub?.(), this.unsub = void 0;
	}
	updated(e) {
		this.toggleAttribute("dark", !!this.hass?.themes?.darkMode), e.has("hass") && !this.unsub && !this.subscribing && !this.retry && this.subscribe();
	}
	async resubscribe() {
		if (this.subscribing || !this.isConnected) return;
		window.clearTimeout(this.retry), this.retry = void 0;
		let e = this.unsub;
		this.unsub = void 0;
		try {
			await e?.();
		} catch {}
		this.since = null, await this.subscribe();
	}
	async subscribe() {
		let e = this.hass?.connection;
		if (!(!e || this.unsub || this.subscribing)) {
			this.subscribing = !0;
			try {
				this.unsub = await e.subscribeMessage((e) => {
					this.data = e, this.status = "ok", this.since = null;
				}, { type: "zephyr_control/subscribe" });
			} catch (e) {
				let t = Date.now();
				this.since ??= t;
				let n = t - this.since < At;
				this.status = Re(e) === "not_loaded" && !n ? "not_loaded" : "reloading", this.retry = window.setTimeout(() => {
					this.retry = void 0, this.subscribe();
				}, n ? jt : Mt);
			} finally {
				this.subscribing = !1;
			}
		}
	}
	render() {
		let e = this.language, t = this.data?.link.state, n = this.data?.appliances.find((e) => e.id === this.planning);
		return O`
      <header>
        <ha-menu-button
          .hass=${this.hass}
          .narrow=${this.narrow}
        ></ha-menu-button>
        <h1>${H(e, "title")}</h1>
        <nav>
          <button
            class="tab ${this.tab === "appliances" ? "on" : ""}"
            aria-pressed=${this.tab === "appliances" ? "true" : "false"}
            @click=${() => this.tab = "appliances"}
          >
            ${H(e, "tabs.appliances")}
          </button>
          ${this.data?.chargers?.length ? O`<button
                class="tab ${this.tab === "charger" ? "on" : ""}"
                aria-pressed=${this.tab === "charger" ? "true" : "false"}
                @click=${() => this.tab = "charger"}
              >
                ${H(e, "tabs.charger")}
              </button>` : A}
          <button
            class="tab ${this.tab === "settings" ? "on" : ""}"
            aria-pressed=${this.tab === "settings" ? "true" : "false"}
            @click=${() => this.tab = "settings"}
          >
            ${Ft}${H(e, "tabs.settings")}
          </button>
        </nav>
        ${t === "ok" ? O`<span class="link" title=${H(e, "link.ok")}
              ><span class="dot"></span
              ><span class="link-text">${H(e, "link.ok")}</span></span
            >` : A}
      </header>
      <main>
        ${this.tab === "settings" ? O`<zephyr-control-settings
              .hass=${this.hass}
              .language=${e}
              .data=${this.data}
              .controlVersion=${this.panel?.config?.version ?? null}
              .adding=${this.adding}
              ?dark=${!!this.hass?.themes?.darkMode}
              @dialog-closed=${() => {
			this.adding && (this.adding = !1, this.tab = "appliances");
		}}
            ></zephyr-control-settings>` : this.tab === "charger" && this.data?.chargers?.length ? O`${this.data.chargers.map((t) => O`<zephyr-control-charger
                  .hass=${this.hass}
                  .language=${e}
                  .data=${this.data}
                  .charger=${t}
                  ?dark=${!!this.hass?.themes?.darkMode}
                ></zephyr-control-charger>`)}` : this.body(e)}
      </main>
      ${n ? O`<zephyr-control-plan-dialog
            .hass=${this.hass}
            .appliance=${n}
            .language=${e}
            ?dark=${!!this.hass?.themes?.darkMode}
            @closed=${() => this.planning = null}
          ></zephyr-control-plan-dialog>` : A}
    `;
	}
	body(e) {
		let t = this.data;
		if (!t) {
			let t = this.status === "not_loaded" ? H(e, "not_loaded") : this.status === "reloading" ? H(e, "reloading") : H(e, "loading");
			return O`<div class="note ${this.status === "not_loaded" ? "bad" : ""}">
        ${t}
      </div>`;
		}
		return O`
      ${this.status === "reloading" ? O`<div class="note">${H(e, "reloading")}</div>` : A}
      ${t.link.state === "ok" ? A : O`<div class="note bad">${H(e, `link.${t.link.state}`)}</div>`}
      ${t.appliances.map((n) => this.card(e, t, n))}
      ${t.appliances.length ? A : this.empty(e)}
    `;
	}
	empty(e) {
		let t = !!this.hass?.user?.is_admin;
		return O`<div class="empty">
      <svg width="72" height="72" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" fill-rule="evenodd" d=${kt} />
      </svg>
      <h2>${H(e, "empty_title")}</h2>
      <p>${H(e, "empty_text")}</p>
      ${t ? O`<button
            class="main"
            @click=${() => {
			this.adding = !0, this.tab = "settings";
		}}
          >
            ${It}${H(e, "settings.add")}
          </button>` : O`<p class="muted">${H(e, "empty_ask_admin")}</p>`}
    </div>`;
	}
	card(e, t, n) {
		let r = this.locale, i = Le(n.reason), a = n.state === "waiting" ? Fe(n.start_deadline, Date.now()) : null, o = [
			"planned",
			"waiting",
			"starting",
			"shadow"
		].includes(n.state), s = n.done_by && (o || n.state === "idle") ? H(e, "sub.done_by", { time: n.done_by }) : n.last_finished ? H(e, "sub.last_finished", { time: z(n.last_finished, r) ?? "" }) : n.done_by ? H(e, "sub.done_by", { time: n.done_by }) : null, c = o ? Ve(t.now, t.horizon_end, n.planned_start, n.planned_finish, n.window_start, n.window_end, n.done_by) : null;
		return O`
      <section class="card">
        <div class="head">
          ${Pt(n.kind)}
          <div class="title">
            <h2>${n.name}</h2>
            ${s ? O`<span class="muted small">${s}</span>` : A}
          </div>
          <span class="chip ${Ne(n.state)}">${H(e, `state.${n.state}`)}</span>
        </div>
        ${i && [
			"waiting",
			"failed",
			"running"
		].includes(n.state) ? O`<div class="note ${n.state === "failed" ? "bad" : "warn"}">
              ${H(e, `reason.${i}`)}${a === null ? A : O` ${H(e, "left", { minutes: a })}`}
            </div>` : A}
        ${n.mode === "shadow" ? O`<div class="muted">${H(e, "shadow")}</div>` : A}
        ${this.stats(e, n, o)}
        ${c ? O`<div class="bar-wrap" aria-hidden="true">
              <div class="bar">
                <div
                  class="span ${c.window ? "window" : ""}"
                  style="left:${c.span.from * 100}%;width:${Math.max(.8, (c.span.to - c.span.from) * 100)}%"
                ></div>
                <div class="mark now"></div>
                ${c.goal === null ? A : O`<div class="mark goal" style="left:${c.goal * 100}%"></div>`}
              </div>
              <div class="ticks">
                <span style="left:0">${H(e, "label.now")}</span>
                ${c.ticks.map((e) => O`<span style="left:${e.at * 100}%" class="mid"
                      >${B(e.ms, r)}</span
                    >`)}
                <span style="right:0">${B(Date.parse(t.horizon_end), r)}</span>
              </div>
            </div>` : A}
        ${this.buttons(e, n)}
        ${this.error?.id === n.id ? O`<div class="note bad">
              ${H(e, "failed", { error: this.error.text })}
            </div>` : A}
      </section>
    `;
	}
	stats(e, t, n) {
		let r = this.locale, i = [];
		if (t.state === "running" || t.state === "done") {
			let n = z(t.started_at, r);
			n && i.push(Q(H(e, "label.started"), n));
		} else if (n) {
			let n = z(t.planned_start, r);
			if (n) i.push(Q(H(e, t.state === "planned" ? "label.start" : "label.planned_start"), n));
			else {
				let n = z(t.window_start, r), a = z(t.window_end, r);
				n && a && i.push(Q(H(e, "label.window"), H(e, "label.window_value", {
					from: n,
					to: a
				})));
			}
		}
		if (n || t.state === "running") {
			let n = z(t.planned_finish, r);
			n && i.push(Q(H(e, "label.finish"), n)), t.cost_eur !== null && i.push(Q(H(e, "label.cost"), V(t.cost_eur, r))), t.cost_now_eur !== null && t.state === "planned" && i.push(Q(H(e, "label.cost_now"), V(t.cost_now_eur, r), !0));
		}
		return i.length ? O`<div class="stats">${i}</div>` : A;
	}
	buttons(e, t) {
		let n = Pe(t.state);
		return n.length ? O`<div class="actions">
      ${n.map((n) => {
			let r = n === "plan" && t.state === "planned" ? H(e, "button.change") : H(e, `button.${n}`);
			return O`<button
          class=${n === "cancel" ? "quiet" : n === "plan" && t.state !== "planned" ? "main" : ""}
          ?disabled=${this.busy !== ""}
          @click=${() => this.act(t, n)}
        >
          ${r}
        </button>`;
		})}
    </div>` : A;
	}
	async act(e, t) {
		if (this.error = null, t === "plan") this.planning = e.id;
		else if (this.hass?.callWS) {
			this.busy = e.id;
			try {
				await this.hass.callWS({
					type: `zephyr_control/${t}`,
					appliance_id: e.id
				});
			} catch (t) {
				this.error = {
					id: e.id,
					text: L(t)
				};
			} finally {
				this.busy = "";
			}
		}
	}
	static {
		this.styles = [U, o`
      :host {
        display: block;
        min-height: 100vh;
        background: var(--z-bg);
        color: var(--z-text);
        font-family: var(--z-font);
        font-size: 15px;
      }
      header {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 56px;
        padding: 0 12px;
        background: var(--z-card);
        border-bottom: 1px solid var(--z-border);
        flex-wrap: wrap;
      }
      h1 {
        margin: 0;
        font: 600 20px var(--z-font-head);
      }
      nav {
        display: flex;
        gap: 4px;
        margin-left: 16px;
      }
      .tab {
        padding: 0 14px;
        border-radius: 999px;
        border: 0;
        background: none;
        color: var(--z-muted);
        font: inherit;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 36px;
      }
      button.tab {
        cursor: pointer;
      }
      .tab.on {
        background: var(--z-track);
        color: var(--z-text);
        font-weight: 600;
      }
      .tab.off {
        color: var(--z-muted);
      }
      .tab small {
        font-size: 12px;
      }
      .link {
        margin-left: auto;
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--z-muted);
        font-size: 13px;
      }
      .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--z-ok);
      }
      main {
        max-width: 960px;
        margin: 0 auto;
        padding: 24px 16px;
        display: grid;
        gap: 16px;
      }
      .card {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 16px 18px;
        display: grid;
        gap: 12px;
      }
      .head {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .icon {
        color: var(--z-muted);
        flex: none;
      }
      .title {
        flex: 1;
        display: grid;
        gap: 2px;
        min-width: 0;
      }
      h2 {
        margin: 0;
        font-size: 17px;
        font-weight: 600;
      }
      .chip {
        padding: 4px 12px;
        border-radius: 999px;
        background: var(--z-track);
        font-size: 13px;
        font-weight: 500;
        white-space: nowrap;
      }
      .chip.good {
        background: var(--z-good-bg);
        color: var(--z-good-text);
      }
      .chip.info {
        background: var(--z-info-bg);
        color: var(--z-info-text);
      }
      .chip.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .chip.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
      .stats {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 32px;
      }
      .stat {
        display: grid;
        gap: 2px;
      }
      .value {
        font-size: 18px;
        font-weight: 600;
      }
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
      }
      .note {
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-info-bg);
        font-size: 14px;
      }
      .note.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .note.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
      .bar-wrap {
        display: grid;
        gap: 4px;
      }
      .bar {
        position: relative;
        height: 14px;
        border-radius: 7px;
        background: var(--z-track);
      }
      .span {
        position: absolute;
        top: 0;
        bottom: 0;
        border-radius: 7px;
        background: var(--z-accent);
      }
      .span.window {
        background: color-mix(in srgb, var(--z-accent) 35%, transparent);
      }
      .mark {
        position: absolute;
        top: -3px;
        bottom: -3px;
        width: 2px;
      }
      .mark.now {
        left: 0;
        background: var(--z-text);
      }
      .mark.goal {
        background: var(--z-goal);
      }
      .ticks {
        position: relative;
        height: 16px;
        color: var(--z-muted);
        font-size: 12px;
      }
      .ticks span {
        position: absolute;
        white-space: nowrap;
      }
      .ticks .mid {
        transform: translateX(-50%);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      button {
        min-height: 44px;
        padding: 0 18px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        cursor: pointer;
      }
      button.main {
        border: 0;
        background: var(--z-accent);
        color: var(--z-on-accent);
        font-weight: 600;
      }
      button.quiet {
        border: 0;
        background: none;
        color: var(--z-bad-text);
      }
      button:disabled {
        opacity: 0.6;
        cursor: default;
      }
      .empty {
        display: grid;
        justify-items: center;
        gap: 16px;
        padding: 32px 16px;
        text-align: center;
        color: var(--z-empty);
      }
      .empty h2 {
        flex: none;
        margin: 0;
        color: var(--z-text);
        font: 600 22px var(--z-font-head);
      }
      .empty p {
        margin: 0;
        max-width: 460px;
        color: var(--z-muted);
      }
      .empty button.main {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      @media (max-width: 600px) {
        nav {
          margin-left: 0;
          order: 3;
          width: 100%;
          padding-bottom: 8px;
        }
        .link-text {
          display: none;
        }
        main {
          padding: 12px;
          gap: 12px;
        }
        .card {
          padding: 14px;
        }
      }
    `];
	}
};
W([F({ attribute: !1 })], $.prototype, "hass", void 0), W([F({ type: Boolean })], $.prototype, "narrow", void 0), W([F({ attribute: !1 })], $.prototype, "panel", void 0), W([I()], $.prototype, "data", void 0), W([I()], $.prototype, "status", void 0), W([I()], $.prototype, "busy", void 0), W([I()], $.prototype, "error", void 0), W([I()], $.prototype, "planning", void 0), W([I()], $.prototype, "tab", void 0), W([I()], $.prototype, "adding", void 0), $ = W([R("zephyr-control-panel")], $);
export { Nt as RESUBSCRIBE_AFTER_MS, $ as ZephyrControlPanel };
