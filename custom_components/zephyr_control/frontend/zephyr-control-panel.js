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
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: f, getOwnPropertySymbols: p, getPrototypeOf: ee } = Object, m = globalThis, h = m.trustedTypes, te = h ? h.emptyScript : "", ne = m.reactiveElementPolyfillSupport, g = (e, t) => e, _ = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? te : null;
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
}, re = (e, t) => !l(e, t), ie = {
	attribute: !0,
	type: String,
	converter: _,
	reflect: !1,
	useDefault: !1,
	hasChanged: re
};
Symbol.metadata ??= Symbol("metadata"), m.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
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
		if (this.hasOwnProperty(g("elementProperties"))) return;
		let e = ee(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(g("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(g("properties"))) {
			let e = this.properties, t = [...f(e), ...p(e)];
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
			let i = (n.converter?.toAttribute === void 0 ? _ : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? _ : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? re)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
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
v.elementStyles = [], v.shadowRootOptions = { mode: "open" }, v[g("elementProperties")] = /* @__PURE__ */ new Map(), v[g("finalized")] = /* @__PURE__ */ new Map(), ne?.({ ReactiveElement: v }), (m.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/lit-html/lit-html.js
var y = globalThis, ae = (e) => e, b = y.trustedTypes, oe = b ? b.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, se = "$lit$", x = `lit$${Math.random().toFixed(9).slice(2)}$`, ce = "?" + x, le = `<${ce}>`, S = document, C = () => S.createComment(""), w = (e) => e === null || typeof e != "object" && typeof e != "function", T = Array.isArray, ue = (e) => T(e) || typeof e?.[Symbol.iterator] == "function", E = "[ 	\n\f\r]", D = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, de = /-->/g, fe = />/g, O = RegExp(`>|${E}(?:([^\\s"'>=/]+)(${E}*=${E}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), pe = /'/g, me = /"/g, he = /^(?:script|style|textarea|title)$/i, ge = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), k = ge(1), A = ge(2), j = Symbol.for("lit-noChange"), M = Symbol.for("lit-nothing"), _e = /* @__PURE__ */ new WeakMap(), N = S.createTreeWalker(S, 129);
function ve(e, t) {
	if (!T(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return oe === void 0 ? t : oe.createHTML(t);
}
var ye = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = D;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === D ? c[1] === "!--" ? o = de : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = O) : (he.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = O) : o = fe : o === O ? c[0] === ">" ? (o = i ?? D, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? O : c[3] === "\"" ? me : pe) : o === me || o === pe ? o = O : o === de || o === fe ? o = D : (o = O, i = void 0);
		let d = o === O && e[t + 1].startsWith("/>") ? " " : "";
		a += o === D ? n + le : l >= 0 ? (r.push(s), n.slice(0, l) + se + n.slice(l) + x + d) : n + x + (l === -2 ? t : d);
	}
	return [ve(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, be = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = ye(t, n);
		if (this.el = e.createElement(l, r), N.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = N.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(se)) {
					let t = u[o++], n = i.getAttribute(e).split(x), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? Se : r[1] === "?" ? Ce : r[1] === "@" ? we : I
					}), i.removeAttribute(e);
				} else e.startsWith(x) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (he.test(i.tagName)) {
					let e = i.textContent.split(x), t = e.length - 1;
					if (t > 0) {
						i.textContent = b ? b.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], C()), N.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], C());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === ce) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(x, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += x.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = S.createElement("template");
		return n.innerHTML = e, n;
	}
};
function P(e, t, n = e, r) {
	if (t === j) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = w(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = P(e, i._$AS(e, t.values), i, r)), t;
}
var xe = class {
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
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? S).importNode(t, !0);
		N.currentNode = r;
		let i = N.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new F(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new Te(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = N.nextNode(), a++);
		}
		return N.currentNode = S, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, F = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = M, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
		e = P(this, e, t), w(e) ? e === M || e == null || e === "" ? (this._$AH !== M && this._$AR(), this._$AH = M) : e !== this._$AH && e !== j && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? ue(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== M && w(this._$AH) ? this._$AA.nextSibling.data = e : this.T(S.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = be.createElement(ve(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new xe(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = _e.get(e.strings);
		return t === void 0 && _e.set(e.strings, t = new be(e)), t;
	}
	k(t) {
		T(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(C()), this.O(C()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = ae(e).nextSibling;
			ae(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, I = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = M, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = M;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = P(this, e, t, 0), a = !w(e) || e !== this._$AH && e !== j, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = P(this, r[n + o], t, o), s === j && (s = this._$AH[o]), a ||= !w(s) || s !== this._$AH[o], s === M ? e = M : e !== M && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === M ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, Se = class extends I {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === M ? void 0 : e;
	}
}, Ce = class extends I {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== M);
	}
}, we = class extends I {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = P(this, e, t, 0) ?? M) === j) return;
		let n = this._$AH, r = e === M && n !== M || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== M && (n === M || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, Te = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		P(this, e);
	}
};
(0, y.litHtmlPolyfillSupport)?.(be, F), (y.litHtmlVersions ??= []).push("3.3.3");
var Ee = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new F(t.insertBefore(C(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, L = globalThis, R = class extends v {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Ee(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return j;
	}
};
R._$litElement$ = !0, R.finalized = !0, L.litElementHydrateSupport?.({ LitElement: R }), (0, L.litElementPolyfillSupport)?.({ LitElement: R }), (L.litElementVersions ??= []).push("4.2.2");
// node_modules/@lit/reactive-element/decorators/property.js
var De = {
	attribute: !0,
	type: String,
	converter: _,
	reflect: !1,
	hasChanged: re
}, Oe = (e = De, t, n) => {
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
function z(e) {
	return (t, n) => typeof n == "object" ? Oe(e, t, n) : ((e, t, n) => {
		let r = t.hasOwnProperty(n);
		return t.constructor.createProperty(n, e), r ? Object.getOwnPropertyDescriptor(t, n) : void 0;
	})(e, t, n);
}
// node_modules/@lit/reactive-element/decorators/state.js
function B(e) {
	return z({
		...e,
		state: !0,
		attribute: !1
	});
}
// src/appliances.ts
function ke(e) {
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
function Ae(e) {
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
function je(e, t) {
	if (!e) return null;
	let n = Date.parse(e);
	return Number.isNaN(n) || n <= t ? null : Math.ceil((n - t) / 6e4);
}
var Me = /* @__PURE__ */ new Set([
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
function Ne(e) {
	if (!e) return null;
	let t = e.split(":").map((e) => e.trim());
	for (let e of t.reverse()) if (Me.has(e)) return e;
	return null;
}
// src/api.ts
function Pe(e) {
	return e && typeof e == "object" && "code" in e ? String(e.code) : null;
}
function V(e) {
	return e && typeof e == "object" && "message" in e ? String(e.message) : String(e);
}
// src/bar.ts
var Fe = (e) => Math.min(1, Math.max(0, e));
function Ie(e, t) {
	let n = /^(\d{1,2}):(\d{2})/.exec(e);
	if (!n) return null;
	let r = new Date(t);
	return r.setHours(Number(n[1]), Number(n[2]), 0, 0), r.getTime() < t && r.setDate(r.getDate() + 1), r.getTime();
}
function Le(e, t, n, r, i, a, o) {
	let s = Date.parse(e), c = Date.parse(t);
	if (Number.isNaN(s) || Number.isNaN(c) || c <= s) return null;
	let l = (e) => (e - s) / (c - s), u = (e, t) => {
		let n = e ? Date.parse(e) : NaN, r = t ? Date.parse(t) : NaN;
		return Number.isNaN(n) || Number.isNaN(r) || r <= s || n >= c ? null : {
			from: Fe(l(n)),
			to: Fe(l(r))
		};
	}, d = u(n, r), f = d ? null : u(i, a);
	if (!d && !f) return null;
	let p = o ? Ie(o, s) : null, ee = p !== null && p <= c ? l(p) : null, m = [], h = new Date(s);
	h.setMinutes(0, 0, 0), h.setHours(Math.ceil((h.getHours() + 1) / 6) * 6);
	for (let e = h.getTime(); e < c; e += 216e5) {
		let t = l(e);
		t > .08 && t < .92 && m.push({
			at: t,
			ms: e
		});
	}
	return {
		span: d ?? f,
		window: !d,
		goal: ee,
		ticks: m
	};
}
// src/define.ts
function H(e) {
	return (t) => (customElements.get(e) || customElements.define(e, t), t);
}
// src/format.ts
function U(e, t, n = Date.now()) {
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
function Re(e, t) {
	return new Intl.DateTimeFormat(t, {
		hour: "2-digit",
		minute: "2-digit"
	}).format(new Date(e));
}
function ze(e, t, n) {
	return new Intl.NumberFormat(t, {
		minimumFractionDigits: n,
		maximumFractionDigits: n
	}).format(e);
}
function W(e, t) {
	let n = new Intl.NumberFormat(t, {
		style: "currency",
		currency: "EUR",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	}).format(Math.abs(e));
	return e < 0 ? "−" + n : n;
}
// src/i18n.ts
var Be = {
	nl: {
		title: "Zephyr Control",
		tabs: {
			appliances: "Apparaten",
			charger: "Laadpaal",
			later: "(later)",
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
		}
	},
	en: {
		title: "Zephyr Control",
		tabs: {
			appliances: "Appliances",
			charger: "Charger",
			later: "(later)",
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
		}
	}
};
function Ve(e) {
	return e?.toLowerCase().startsWith("nl") ? "nl" : "en";
}
function G(e, t, n = {}) {
	let r = (e) => {
		let n = e;
		for (let e of t.split(".")) {
			if (typeof n != "object" || !n) return;
			n = n[e];
		}
		return typeof n == "string" ? n : void 0;
	};
	return (r(Be[e]) ?? r(Be.en) ?? t).replace(/\{(\w+)\}/g, (e, t) => t in n ? String(n[t]) : e);
}
// src/theme.ts
var K = o`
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
    --z-good-bg: #163b33;
    --z-good-text: #9fe3cf;
    --z-bad-bg: #3d1a1a;
    --z-bad-text: #f5b4b4;
  }
`;
// \0@oxc-project+runtime@0.161.0/helpers/esm/decorate.js
function q(e, t, n, r) {
	var i = arguments.length, a = i < 3 ? t : r === null ? r = Object.getOwnPropertyDescriptor(t, n) : r, o;
	if (typeof Reflect == "object" && typeof Reflect.decorate == "function") a = Reflect.decorate(e, t, n, r);
	else for (var s = e.length - 1; s >= 0; s--) (o = e[s]) && (a = (i < 3 ? o(a) : i > 3 ? o(t, n, a) : o(t, n)) || a);
	return i > 3 && a && Object.defineProperty(t, n, a), a;
}
// src/dialog.ts
var J = class extends R {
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
				this.preview = Pe(t) === "preview_unsupported" ? { kind: "none" } : {
					kind: "error",
					text: V(t)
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
			this.error = G(this.language, "failed", { error: V(e) });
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
		return t ? k`
      <div class="scrim" @click=${this.close}></div>
      <div class="box" role="dialog" aria-modal="true" aria-labelledby="title">
        <h2 id="title">${G(e, "dialog.title", { name: t.name })}</h2>
        <div class="two">
          <label
            >${G(e, "dialog.earliest")}
            <input
              type="time"
              .value=${this.earliest}
              placeholder=${G(e, "dialog.earliest_now")}
              @change=${(e) => {
			this.earliest = e.target.value, this.ask();
		}}
          /></label>
          <label
            >${G(e, "dialog.done_by")}
            <input
              type="time"
              .value=${this.doneBy}
              @change=${(e) => {
			this.doneBy = e.target.value, this.ask();
		}}
          /></label>
        </div>
        <label
          >${G(e, "dialog.runs")}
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
		].map((n) => k`<option value=${n} ?selected=${n === this.runs}>
                  ${G(e, "dialog.run_n", { n })}${n === 1 ? this.learned(t) : ""}
                </option>`)}
          </select>
        </label>
        ${this.proposal()}
        ${this.error ? k`<div class="note bad">${this.error}</div>` : M}
        <div class="actions">
          <button class="quiet" @click=${this.close}>
            ${G(e, "dialog.cancel")}
          </button>
          <button class="main" ?disabled=${this.busy} @click=${this.plan}>
            ${G(e, "dialog.plan")}
          </button>
        </div>
      </div>
    ` : k``;
	}
	learned(e) {
		let t = e.profile;
		if (!t) return "";
		let n = [];
		return t.duration_min !== null && n.push(G(this.language, "dialog.minutes", { n: t.duration_min })), t.energy_kwh !== null && n.push(G(this.language, "dialog.kwh", { n: ze(t.energy_kwh, this.locale, 1) })), n.length ? ` (${G(this.language, "dialog.learned", { what: n.join(", ") })})` : "";
	}
	proposal() {
		let e = this.language, t = this.preview;
		if (t.kind === "none") return M;
		if (t.kind === "asking") return k`<div class="proposal muted">${G(e, "dialog.asking")}</div>`;
		if (t.kind === "error") return k`<div class="note bad">${G(e, "failed", { error: t.text })}</div>`;
		let n = t.preview, r = U(n.start, this.locale), i = U(n.finish, this.locale), a = n.cost_eur !== null && n.cost_now_eur !== null && n.cost_now_eur > n.cost_eur ? n.cost_now_eur - n.cost_eur : null, o = [];
		return n.solar_share !== null && n.solar_share >= .05 && o.push(G(e, "dialog.solar", { pct: Math.round(n.solar_share * 100) })), a !== null && o.push(G(e, "dialog.cheaper", { amount: W(a, this.locale) })), k`<div class="proposal">
      <span class="muted small">${G(e, "dialog.proposal")}</span>
      <div class="stats">
        ${r ? He(G(e, "label.start"), r) : M}
        ${i ? He(G(e, "label.finish"), i) : M}
        ${n.cost_eur === null ? M : He(G(e, "label.cost"), W(n.cost_eur, this.locale))}
      </div>
      ${!n.reachable && this.doneBy ? k`<span class="warn-text"
            >${G(e, "dialog.unreachable", { time: this.doneBy })}</span
          >` : o.length ? k`<span class="good-text">${o.join("; ")}.</span>` : M}
    </div>`;
	}
	static {
		this.styles = [K, o`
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
q([z({ attribute: !1 })], J.prototype, "hass", void 0), q([z({ attribute: !1 })], J.prototype, "appliance", void 0), q([z({ attribute: !1 })], J.prototype, "language", void 0), q([z({
	type: Boolean,
	reflect: !0
})], J.prototype, "dark", void 0), q([B()], J.prototype, "earliest", void 0), q([B()], J.prototype, "doneBy", void 0), q([B()], J.prototype, "runs", void 0), q([B()], J.prototype, "preview", void 0), q([B()], J.prototype, "busy", void 0), q([B()], J.prototype, "error", void 0), J = q([H("zephyr-control-plan-dialog")], J);
function He(e, t) {
	return k`<div class="stat">
    <span class="muted small">${e}</span><span class="value">${t}</span>
  </div>`;
}
var Ue = "appliance", We = /* @__PURE__ */ new Set([
	"running_w",
	"confirm_within",
	"start_grace",
	"power_entity"
]);
function Ge(e) {
	let t = e.selector ?? {};
	return "text" in t ? "text" : "time" in t ? "time" : "number" in t ? "number" : "select" in t ? "choice" : "device" in t ? "device" : "entity" in t ? "entity" : "unknown";
}
function Ke(e) {
	let t = e.selector?.select?.options;
	return Array.isArray(t) ? t.map((e) => typeof e == "string" ? e : String(e.value)) : [];
}
function qe(e) {
	let t = e.selector?.number?.unit_of_measurement;
	return typeof t == "string" ? t : null;
}
function Je(e) {
	return e.description?.suggested_value ?? e.default ?? "";
}
function Ye(e) {
	return We.has(e.name) ? !e.required || Je(e) !== "" : !1;
}
function Xe(e) {
	return e === "entities" ? 3 : e === "user" ? 1 : 2;
}
function Ze(e, t) {
	let n = {};
	for (let r of e) {
		let e = t[r.name];
		if (e != null && e !== "") {
			if (Ge(r) === "number") {
				let t = Number(e);
				Number.isNaN(t) || (n[r.name] = t);
			} else Ge(r) === "time" ? n[r.name] = /^\d{1,2}:\d{2}$/.test(String(e)) ? `${e}:00` : e : n[r.name] = e;
		}
	}
	return n;
}
function Qe(e) {
	let t = /^(\d{1,2}):(\d{2})/.exec(String(e ?? ""));
	return t ? `${t[1].padStart(2, "0")}:${t[2]}` : "";
}
function $e(e, t, n) {
	return Object.values(e.devices ?? {}).filter((e) => !t || (e.config_entries ?? []).some((e) => n[e] === t)).map((e) => ({
		id: e.id,
		name: e.name_by_user || e.name || e.id
	})).sort((e, t) => e.name.localeCompare(t.name));
}
function et(e, t) {
	let n = t ?? {}, r = Array.isArray(n.include_entities) ? n.include_entities : null, i = [].concat(n.domain ?? []).map(String).filter(Boolean), a = [].concat(n.device_class ?? []).map(String).filter(Boolean);
	return (r ?? Object.keys(e.states)).filter((t) => {
		let n = e.states[t];
		return !(!r && !n || i.length && !i.includes(t.split(".")[0]) || a.length && !a.includes(String(n?.attributes.device_class ?? "")));
	}).map((t) => ({
		id: t,
		name: String(e.states[t]?.attributes.friendly_name ?? t)
	})).sort((e, t) => e.name.localeCompare(t.name));
}
var Y = "config/config_entries/subentries/flow";
function tt(e, t) {
	return e.callApi("POST", Y, {
		handler: [t, Ue],
		show_advanced_options: !1
	});
}
function nt(e, t, n) {
	return e.callApi("POST", Y, {
		handler: [t, Ue],
		show_advanced_options: !1,
		source: "reconfigure",
		subentry_id: n
	});
}
function rt(e, t, n) {
	return e.callApi("POST", `${Y}/${t}`, n);
}
function it(e, t) {
	return e.callApi("DELETE", `${Y}/${t}`);
}
function at(e, t, n) {
	return e.callWS({
		type: "config_entries/subentries/delete",
		entry_id: t,
		subentry_id: n
	});
}
async function ot(e) {
	let t = await e.callWS({ type: "config_entries/get" }), n = {};
	for (let e of t) n[e.entry_id] = e.domain;
	return {
		controlEntryId: t.find((e) => e.domain === "zephyr_control")?.entry_id ?? null,
		domains: n
	};
}
// src/flow-dialog.ts
var st = /* @__PURE__ */ new Set(["home_connect", "miele"]), X = class extends R {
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
				this.show(this.subentryId ? await nt(this.hass, this.entryId, this.subentryId) : await tt(this.hass, this.entryId));
			} catch (e) {
				this.error = G(this.language, "failed", { error: V(e) });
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
		for (let t of e.data_schema ?? []) n[t.name] = Je(t);
		this.values = n, this.open = Object.keys(e.errors ?? {}).some((t) => (e.data_schema ?? []).some((e) => e.name === t && Ye(e))), this.updateComplete.then(() => this.renderRoot.querySelector("input, select, button.chip")?.focus());
	}
	async next() {
		if (!this.hass || !this.step) return;
		let e = this.step.data_schema ?? [];
		this.step.step_id === "user" && (this.name = String(this.values.name ?? ""), this.adapter = String(this.values.adapter ?? "")), this.busy = !0, this.error = "";
		try {
			this.show(await rt(this.hass, this.step.flow_id, Ze(e, this.values)));
		} catch (e) {
			this.error = G(this.language, "failed", { error: V(e) });
		} finally {
			this.busy = !1;
		}
	}
	async cancel() {
		if (this.step && !this.done && this.hass) try {
			await it(this.hass, this.step.flow_id);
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
		return st.has(this.adapter) ? 3 : 2;
	}
	label(e) {
		let t = `flow.field.${e}`, n = G(this.language, t, { adapter: G(this.language, `flow.option.adapter.${this.adapter}`) });
		return n === t ? e : n;
	}
	hint(e) {
		let t = `flow.hint.${e}`, n = G(this.language, t);
		return n === t ? null : n;
	}
	optionLabel(e, t) {
		let n = `flow.option.${e}.${t}`, r = G(this.language, n);
		return r === n ? t : r;
	}
	errorFor(e) {
		if (!e) return null;
		let t = `flow.error.${e}`, n = G(this.language, t);
		return n === t ? e : n;
	}
	render() {
		let e = this.language, t = this.step, n = t?.step_id, r = n === "reconfigure", i = Xe(n), a = r || n === "entities" || n === "details" && !st.has(this.adapter), o = t?.data_schema ?? [], s = o.filter((e) => !Ye(e)), c = o.filter((e) => Ye(e)), l = t?.errors ?? {};
		return k`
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
          ${t && !r ? k`<span class="muted small"
                >${G(e, "flow.step", {
			n: i,
			total: this.total
		})}</span
              >` : M}
          <h2 id="title">
            ${G(e, `flow.title.${n ?? "user"}`, { name: this.name })}
          </h2>
        </div>
        ${n === "entities" ? k`<div class="note">${G(e, "flow.entities_note")}</div>` : M}
        ${s.map((e) => this.field(e, l[e.name]))}
        ${c.length ? k`<details ?open=${this.open} @toggle=${(e) => this.open = e.target.open}>
              <summary>${G(e, "flow.advanced")}</summary>
              <div class="advanced">
                ${c.map((e) => this.field(e, l[e.name]))}
              </div>
            </details>` : M}
        ${l.base ? k`<div class="note bad">${this.errorFor(l.base)}</div>` : M}
        ${this.error ? k`<div class="note bad">${this.error}</div>` : M}
        <div class="actions">
          <button type="button" class="quiet" @click=${() => this.cancel()}>
            ${G(e, "flow.cancel")}
          </button>
          <button type="submit" class="main" ?disabled=${this.busy || !t}>
            ${G(e, r ? "flow.save" : a ? "flow.add" : "flow.next")}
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
		let n = this.values[e.name], r = this.hint(e.name), i = this.errorFor(t), a = this.label(e.name), o = k`${r ? k`<span class="hint">${r}</span>` : M}${i ? k`<span class="field-error">${i}</span>` : M}`, s = Ge(e);
		if (s === "choice") {
			let t = Ke(e);
			return t.length <= 4 ? k`<div class="field" role="group" aria-label=${a}>
          <span>${a}</span>
          <div class="chips">
            ${t.map((t) => k`<button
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
			return this.select(e, a, $e(this.hass, typeof t == "string" ? t : void 0, this.entryDomains), o);
		}
		if (s === "entity") return this.select(e, a, et(this.hass, e.selector?.entity), o);
		let c = s === "number" ? qe(e) : null;
		return k`<label class="field">
      <span>${a}</span>
      <span class="input-wrap">
        <input
          type=${s === "time" ? "time" : s === "number" ? "number" : "text"}
          .value=${s === "time" ? Qe(n) : String(n ?? "")}
          ?required=${!!e.required && s !== "time"}
          @input=${(t) => this.set(e.name, t.target.value)}
        />${c ? k`<span class="unit">${c}</span>` : M}
      </span>
      ${o}
    </label>`;
	}
	select(e, t, n, r) {
		let i = String(this.values[e.name] ?? "");
		return k`<label class="field">
      <span>${t}</span>
      <select
        @change=${(t) => this.set(e.name, t.target.value)}
      >
        <option value="" ?selected=${i === ""}>
          ${e.required ? G(this.language, "flow.choose") : G(this.language, "flow.none")}
        </option>
        ${n.map((e) => k`<option value=${e.id} ?selected=${e.id === i}>${e.name}</option>`)}
      </select>
      ${r}
    </label>`;
	}
	static {
		this.styles = [K, o`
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
q([z({ attribute: !1 })], X.prototype, "hass", void 0), q([z({ attribute: !1 })], X.prototype, "language", void 0), q([z({ attribute: !1 })], X.prototype, "entryId", void 0), q([z({ attribute: !1 })], X.prototype, "subentryId", void 0), q([z({ attribute: !1 })], X.prototype, "applianceName", void 0), q([z({ attribute: !1 })], X.prototype, "entryDomains", void 0), q([z({
	type: Boolean,
	reflect: !0
})], X.prototype, "dark", void 0), q([B()], X.prototype, "step", void 0), q([B()], X.prototype, "values", void 0), q([B()], X.prototype, "busy", void 0), q([B()], X.prototype, "error", void 0), q([B()], X.prototype, "open", void 0), X = q([H("zephyr-control-flow-dialog")], X);
// src/settings.ts
var ct = k`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>`, Z = class extends R {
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
			let e = await ot(this.hass);
			this.entryId = e.controlEntryId, this.domains = e.domains, this.adding && this.openAdd();
		} catch (e) {
			this.error = G(this.language, "failed", { error: V(e) });
		}
	}
	openAdd() {
		this.entryId && (this.dialog = {
			subentryId: "",
			name: ""
		});
	}
	async removeOne(e) {
		if (this.hass && this.entryId) {
			this.error = "";
			try {
				await at(this.hass, this.entryId, e.id);
			} catch (e) {
				this.error = G(this.language, "failed", { error: V(e) });
			} finally {
				this.asking = null;
			}
		}
	}
	render() {
		let e = this.language, t = !!this.hass?.user?.is_admin, n = this.data?.appliances ?? [], r = this.data?.link;
		return k`
      <section class="card">
        <div class="head">
          <h2>${G(e, "settings.appliances")}</h2>
          ${t ? k`<button class="main" ?disabled=${!this.entryId} @click=${this.openAdd}>
                ${ct}${G(e, "settings.add")}
              </button>` : M}
        </div>
        ${t ? M : k`<div class="muted">${G(e, "settings.admin_only")}</div>`}
        ${n.map((n) => this.row(e, n, t))}
        ${this.error ? k`<div class="note bad">${this.error}</div>` : M}
      </section>
      <section class="card">
        <h2>${G(e, "settings.link")}</h2>
        <div class="facts">
          <div class="fact">
            <span class="muted small">${G(e, "settings.link_state")}</span>
            <span
              >${r?.state === "ok" ? G(e, "settings.link_ok") : r ? G(e, `link.${r.state}`) : "—"}</span
            >
          </div>
          <div class="fact">
            <span class="muted small">${G(e, "settings.zephyr")}</span>
            <span>${r?.zephyr_version ?? "—"}</span>
          </div>
          <div class="fact">
            <span class="muted small">${G(e, "settings.control")}</span>
            <span>${this.controlVersion ?? "—"}</span>
          </div>
        </div>
      </section>
      ${this.dialog && this.entryId ? k`<zephyr-control-flow-dialog
            .hass=${this.hass}
            .language=${e}
            .entryId=${this.entryId}
            .subentryId=${this.dialog.subentryId}
            .applianceName=${this.dialog.name}
            .entryDomains=${this.domains}
            ?dark=${this.dark}
            @closed=${() => {
			this.dialog = null, this.dispatchEvent(new CustomEvent("dialog-closed", {
				bubbles: !0,
				composed: !0
			}));
		}}
          ></zephyr-control-flow-dialog>` : M}
    `;
	}
	row(e, t, n) {
		let r = [G(e, `kind.${t.kind}`)];
		t.done_by && r.push(G(e, "settings.ready_by", { time: t.done_by }));
		let i = this.asking === t.id;
		return k`<div class="row">
      <div class="what">
        <span class="name"
          >${t.name}
          ${t.mode === "shadow" ? k`<span class="chip warn">${G(e, "settings.shadow")}</span>` : M}</span
        >
        <span class="muted small">${r.join(" · ")}</span>
      </div>
      ${n && !i ? k`<button @click=${() => this.dialog = {
			subentryId: t.id,
			name: t.name
		}}>
              ${G(e, "settings.change")}
            </button>
            <button class="quiet" @click=${() => this.asking = t.id}>
              ${G(e, "settings.remove")}
            </button>` : M}
      ${i ? k`<div class="ask">
            <span>${G(e, "settings.remove_ask", { name: t.name })}</span>
            <button @click=${() => this.asking = null}>${G(e, "settings.remove_no")}</button>
            <button class="danger" @click=${() => this.removeOne(t)}>
              ${G(e, "settings.remove_yes")}
            </button>
          </div>` : M}
    </div>`;
	}
	static {
		this.styles = [K, o`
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
q([z({ attribute: !1 })], Z.prototype, "hass", void 0), q([z({ attribute: !1 })], Z.prototype, "language", void 0), q([z({ attribute: !1 })], Z.prototype, "data", void 0), q([z({ attribute: !1 })], Z.prototype, "controlVersion", void 0), q([z({
	type: Boolean,
	reflect: !0
})], Z.prototype, "dark", void 0), q([z({ type: Boolean })], Z.prototype, "adding", void 0), q([B()], Z.prototype, "entryId", void 0), q([B()], Z.prototype, "domains", void 0), q([B()], Z.prototype, "dialog", void 0), q([B()], Z.prototype, "asking", void 0), q([B()], Z.prototype, "error", void 0), Z = q([H("zephyr-control-settings")], Z);
// src/logo.ts
var lt = "M7.49 20.82C7.49 20.80 8.19 19.78 8.72 19.03C9.95 17.30 11.04 15.73 11.20 15.46C11.22 15.42 11.16 15.41 10.83 15.43C9.35 15.51 8.52 15.56 8.36 15.56L8.18 15.56L8.30 15.41C8.41 15.27 8.92 14.62 10.90 12.10L11.51 11.31L12.59 10.73C14.08 9.94 15.54 9.18 15.58 9.18C15.62 9.18 14.06 11.25 12.81 12.85L12.24 13.59L13.96 13.60L15.69 13.62L14.68 14.58C11.88 17.25 7.47 21.07 7.49 20.82ZM20.20 20.70C19.98 20.62 19.80 20.48 19.70 20.32L19.61 20.16L17.30 20.16L14.99 20.16L14.90 20.05C14.77 19.91 14.78 19.76 14.91 19.63L15.01 19.53L17.31 19.53L19.62 19.53L19.69 19.40C19.99 18.81 20.88 18.78 21.20 19.35L21.31 19.53L22.09 19.53L22.86 19.53L22.95 19.62C23.07 19.74 23.07 19.94 22.94 20.07L22.85 20.16L22.08 20.16L21.31 20.16L21.24 20.28C21.05 20.64 20.57 20.83 20.20 20.70ZM17.01 18.71C16.81 18.65 16.63 18.51 16.51 18.31L16.40 18.14L15.65 18.14C14.91 18.14 14.91 18.14 14.82 18.05C14.66 17.89 14.67 17.66 14.85 17.53C14.94 17.46 15.01 17.46 15.69 17.45L16.43 17.43L16.52 17.28C16.78 16.88 17.32 16.75 17.76 16.98C17.91 17.06 18.10 17.25 18.14 17.37C18.16 17.44 18.18 17.44 20.51 17.45L22.87 17.46L22.97 17.57C23.11 17.73 23.11 17.90 22.97 18.03L22.87 18.14L20.53 18.14L18.20 18.14L18.15 18.24C18.00 18.61 17.44 18.85 17.01 18.71ZM20.17 16.59C19.90 16.49 19.62 16.23 19.62 16.09C19.62 16.05 19.09 16.04 17.35 16.04C15.86 16.04 15.06 16.03 15.01 16.01C14.79 15.89 14.80 15.49 15.03 15.39C15.10 15.36 15.70 15.35 17.35 15.35L19.57 15.35L19.69 15.16C19.88 14.87 20.08 14.77 20.45 14.77C20.82 14.77 21.03 14.87 21.22 15.16L21.33 15.33L22.10 15.35L22.87 15.36L22.95 15.46C23.07 15.61 23.07 15.81 22.93 15.94L22.83 16.04L22.08 16.04L21.34 16.04L21.24 16.20C21.02 16.55 20.55 16.72 20.17 16.59ZM5.90 13.92C5.38 13.87 4.80 13.71 4.34 13.48C4.07 13.34 3.72 13.14 3.72 13.11C3.72 13.10 3.87 13.12 4.06 13.14C4.60 13.22 5.80 13.18 6.44 13.07C7.36 12.91 8.45 12.58 9.32 12.21C9.54 12.11 9.74 12.04 9.75 12.05C9.79 12.10 8.86 12.96 8.55 13.17C7.69 13.76 6.84 14.00 5.90 13.92ZM18.42 13.02C17.04 12.82 16.00 11.89 15.90 10.77C15.80 9.59 16.92 8.55 18.05 8.78L18.16 8.80L17.93 9.04C17.54 9.44 17.39 9.91 17.50 10.33C17.82 11.48 19.41 11.67 20.46 10.68C21.05 10.12 21.34 9.44 21.34 8.57C21.34 6.10 18.67 4.51 15.79 5.26C14.97 5.47 14.36 5.78 11.91 7.23C10.57 8.02 9.70 8.47 8.79 8.84C6.40 9.82 4.06 9.89 2.43 9.05C2.08 8.87 1.66 8.59 1.63 8.52C1.62 8.49 1.63 8.48 1.66 8.49C1.76 8.56 2.53 8.76 2.99 8.84C5.22 9.24 7.42 8.83 9.49 7.64C10.26 7.20 10.97 6.70 12.05 5.83C14.38 3.96 15.79 3.34 17.68 3.34C20.68 3.35 22.82 5.41 22.92 8.39C23.00 10.89 21.23 12.97 18.97 13.03C18.72 13.03 18.47 13.03 18.42 13.02ZM4.64 12.24C3.78 12.15 2.85 11.89 2.10 11.51C1.65 11.29 1.04 10.90 1.08 10.86C1.09 10.85 1.22 10.88 1.38 10.92C3.11 11.36 5.30 11.19 7.55 10.44C8.91 9.99 9.99 9.49 12.63 8.11C15.63 6.53 17.13 6.13 18.56 6.55C19.86 6.92 20.62 8.03 20.33 9.12C20.22 9.57 19.80 10.06 19.46 10.17C19.39 10.19 19.39 10.18 19.48 9.99C19.92 9.11 19.36 8.17 18.22 7.86C17.90 7.78 17.03 7.78 16.62 7.86C15.57 8.09 14.35 8.64 11.81 10.03C8.25 11.98 6.71 12.45 4.64 12.24Z", ut = 6e4, dt = 2e3, ft = 1e4;
function pt(e) {
	return k`<svg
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
    ${e === "dishwasher" ? A`<path d="M4 8h16"/><circle cx="8" cy="5.5" r="0.6"/><path d="M8 13h8M8 16h8"/>` : e === "dryer" ? A`<circle cx="12" cy="13" r="5"/><path d="M9.5 13a2.5 2.5 0 0 1 5 0"/>` : A`<circle cx="12" cy="13" r="5"/><circle cx="8" cy="5.5" r="0.6"/>`}
  </svg>`;
}
var mt = k`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></svg>`, ht = k`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>`;
function Q(e, t, n = !1) {
	return k`<div class="stat">
    <span class="muted small">${e}</span
    ><span class="value ${n ? "muted" : ""}">${t}</span>
  </div>`;
}
var $ = class extends R {
	constructor(...e) {
		super(...e), this.narrow = !1, this.data = null, this.status = "loading", this.busy = "", this.error = null, this.planning = null, this.tab = "appliances", this.adding = !1, this.subscribing = !1, this.since = null;
	}
	get language() {
		return Ve(this.hass?.locale?.language ?? this.hass?.language);
	}
	get locale() {
		return this.hass?.locale?.language ?? this.hass?.language ?? "en";
	}
	connectedCallback() {
		super.connectedCallback(), this.hass && this.subscribe();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), window.clearTimeout(this.retry), this.unsub?.(), this.unsub = void 0;
	}
	updated(e) {
		this.toggleAttribute("dark", !!this.hass?.themes?.darkMode), e.has("hass") && !this.unsub && !this.subscribing && !this.retry && this.subscribe();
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
				let n = t - this.since < ut;
				this.status = Pe(e) === "not_loaded" && !n ? "not_loaded" : "reloading", this.retry = window.setTimeout(() => {
					this.retry = void 0, this.subscribe();
				}, n ? dt : ft);
			} finally {
				this.subscribing = !1;
			}
		}
	}
	render() {
		let e = this.language, t = this.data?.link.state, n = this.data?.appliances.find((e) => e.id === this.planning);
		return k`
      <header>
        <ha-menu-button
          .hass=${this.hass}
          .narrow=${this.narrow}
        ></ha-menu-button>
        <h1>${G(e, "title")}</h1>
        <nav>
          <button
            class="tab ${this.tab === "appliances" ? "on" : ""}"
            aria-pressed=${this.tab === "appliances" ? "true" : "false"}
            @click=${() => this.tab = "appliances"}
          >
            ${G(e, "tabs.appliances")}
          </button>
          <span class="tab off"
            >${G(e, "tabs.charger")}
            <small>${G(e, "tabs.later")}</small></span
          >
          <button
            class="tab ${this.tab === "settings" ? "on" : ""}"
            aria-pressed=${this.tab === "settings" ? "true" : "false"}
            @click=${() => this.tab = "settings"}
          >
            ${mt}${G(e, "tabs.settings")}
          </button>
        </nav>
        ${t === "ok" ? k`<span class="link" title=${G(e, "link.ok")}
              ><span class="dot"></span
              ><span class="link-text">${G(e, "link.ok")}</span></span
            >` : M}
      </header>
      <main>
        ${this.tab === "settings" ? k`<zephyr-control-settings
              .hass=${this.hass}
              .language=${e}
              .data=${this.data}
              .controlVersion=${this.panel?.config?.version ?? null}
              .adding=${this.adding}
              ?dark=${!!this.hass?.themes?.darkMode}
              @dialog-closed=${() => {
			this.adding && (this.adding = !1, this.tab = "appliances");
		}}
            ></zephyr-control-settings>` : this.body(e)}
      </main>
      ${n ? k`<zephyr-control-plan-dialog
            .hass=${this.hass}
            .appliance=${n}
            .language=${e}
            ?dark=${!!this.hass?.themes?.darkMode}
            @closed=${() => this.planning = null}
          ></zephyr-control-plan-dialog>` : M}
    `;
	}
	body(e) {
		let t = this.data;
		if (!t) {
			let t = this.status === "not_loaded" ? G(e, "not_loaded") : this.status === "reloading" ? G(e, "reloading") : G(e, "loading");
			return k`<div class="note ${this.status === "not_loaded" ? "bad" : ""}">
        ${t}
      </div>`;
		}
		return k`
      ${this.status === "reloading" ? k`<div class="note">${G(e, "reloading")}</div>` : M}
      ${t.link.state === "ok" ? M : k`<div class="note bad">${G(e, `link.${t.link.state}`)}</div>`}
      ${t.appliances.map((n) => this.card(e, t, n))}
      ${t.appliances.length ? M : this.empty(e)}
    `;
	}
	empty(e) {
		let t = !!this.hass?.user?.is_admin;
		return k`<div class="empty">
      <svg width="72" height="72" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" fill-rule="evenodd" d=${lt} />
      </svg>
      <h2>${G(e, "empty_title")}</h2>
      <p>${G(e, "empty_text")}</p>
      ${t ? k`<button
            class="main"
            @click=${() => {
			this.adding = !0, this.tab = "settings";
		}}
          >
            ${ht}${G(e, "settings.add")}
          </button>` : k`<p class="muted">${G(e, "empty_ask_admin")}</p>`}
    </div>`;
	}
	card(e, t, n) {
		let r = this.locale, i = Ne(n.reason), a = n.state === "waiting" ? je(n.start_deadline, Date.now()) : null, o = [
			"planned",
			"waiting",
			"starting",
			"shadow"
		].includes(n.state), s = n.done_by && (o || n.state === "idle") ? G(e, "sub.done_by", { time: n.done_by }) : n.last_finished ? G(e, "sub.last_finished", { time: U(n.last_finished, r) ?? "" }) : n.done_by ? G(e, "sub.done_by", { time: n.done_by }) : null, c = o ? Le(t.now, t.horizon_end, n.planned_start, n.planned_finish, n.window_start, n.window_end, n.done_by) : null;
		return k`
      <section class="card">
        <div class="head">
          ${pt(n.kind)}
          <div class="title">
            <h2>${n.name}</h2>
            ${s ? k`<span class="muted small">${s}</span>` : M}
          </div>
          <span class="chip ${ke(n.state)}">${G(e, `state.${n.state}`)}</span>
        </div>
        ${i && [
			"waiting",
			"failed",
			"running"
		].includes(n.state) ? k`<div class="note ${n.state === "failed" ? "bad" : "warn"}">
              ${G(e, `reason.${i}`)}${a === null ? M : k` ${G(e, "left", { minutes: a })}`}
            </div>` : M}
        ${n.mode === "shadow" ? k`<div class="muted">${G(e, "shadow")}</div>` : M}
        ${this.stats(e, n, o)}
        ${c ? k`<div class="bar-wrap" aria-hidden="true">
              <div class="bar">
                <div
                  class="span ${c.window ? "window" : ""}"
                  style="left:${c.span.from * 100}%;width:${Math.max(.8, (c.span.to - c.span.from) * 100)}%"
                ></div>
                <div class="mark now"></div>
                ${c.goal === null ? M : k`<div class="mark goal" style="left:${c.goal * 100}%"></div>`}
              </div>
              <div class="ticks">
                <span style="left:0">${G(e, "label.now")}</span>
                ${c.ticks.map((e) => k`<span style="left:${e.at * 100}%" class="mid"
                      >${Re(e.ms, r)}</span
                    >`)}
                <span style="right:0">${Re(Date.parse(t.horizon_end), r)}</span>
              </div>
            </div>` : M}
        ${this.buttons(e, n)}
        ${this.error?.id === n.id ? k`<div class="note bad">
              ${G(e, "failed", { error: this.error.text })}
            </div>` : M}
      </section>
    `;
	}
	stats(e, t, n) {
		let r = this.locale, i = [];
		if (t.state === "running" || t.state === "done") {
			let n = U(t.started_at, r);
			n && i.push(Q(G(e, "label.started"), n));
		} else if (n) {
			let n = U(t.planned_start, r);
			if (n) i.push(Q(G(e, t.state === "planned" ? "label.start" : "label.planned_start"), n));
			else {
				let n = U(t.window_start, r), a = U(t.window_end, r);
				n && a && i.push(Q(G(e, "label.window"), G(e, "label.window_value", {
					from: n,
					to: a
				})));
			}
		}
		if (n || t.state === "running") {
			let n = U(t.planned_finish, r);
			n && i.push(Q(G(e, "label.finish"), n)), t.cost_eur !== null && i.push(Q(G(e, "label.cost"), W(t.cost_eur, r))), t.cost_now_eur !== null && t.state === "planned" && i.push(Q(G(e, "label.cost_now"), W(t.cost_now_eur, r), !0));
		}
		return i.length ? k`<div class="stats">${i}</div>` : M;
	}
	buttons(e, t) {
		let n = Ae(t.state);
		return n.length ? k`<div class="actions">
      ${n.map((n) => {
			let r = n === "plan" && t.state === "planned" ? G(e, "button.change") : G(e, `button.${n}`);
			return k`<button
          class=${n === "cancel" ? "quiet" : n === "plan" && t.state !== "planned" ? "main" : ""}
          ?disabled=${this.busy !== ""}
          @click=${() => this.act(t, n)}
        >
          ${r}
        </button>`;
		})}
    </div>` : M;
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
					text: V(t)
				};
			} finally {
				this.busy = "";
			}
		}
	}
	static {
		this.styles = [K, o`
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
q([z({ attribute: !1 })], $.prototype, "hass", void 0), q([z({ type: Boolean })], $.prototype, "narrow", void 0), q([z({ attribute: !1 })], $.prototype, "panel", void 0), q([B()], $.prototype, "data", void 0), q([B()], $.prototype, "status", void 0), q([B()], $.prototype, "busy", void 0), q([B()], $.prototype, "error", void 0), q([B()], $.prototype, "planning", void 0), q([B()], $.prototype, "tab", void 0), q([B()], $.prototype, "adding", void 0), $ = q([H("zephyr-control-panel")], $);
export { $ as ZephyrControlPanel };
