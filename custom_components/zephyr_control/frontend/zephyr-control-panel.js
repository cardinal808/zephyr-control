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
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: ee, getOwnPropertySymbols: te, getPrototypeOf: ne } = Object, f = globalThis, re = f.trustedTypes, ie = re ? re.emptyScript : "", ae = f.reactiveElementPolyfillSupport, p = (e, t) => e, m = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? ie : null;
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
}, h = (e, t) => !l(e, t), g = {
	attribute: !0,
	type: String,
	converter: m,
	reflect: !1,
	useDefault: !1,
	hasChanged: h
};
Symbol.metadata ??= Symbol("metadata"), f.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var _ = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = g) {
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
		return this.elementProperties.get(e) ?? g;
	}
	static _$Ei() {
		if (this.hasOwnProperty(p("elementProperties"))) return;
		let e = ne(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(p("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(p("properties"))) {
			let e = this.properties, t = [...ee(e), ...te(e)];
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
			let i = (n.converter?.toAttribute === void 0 ? m : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? m : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? h)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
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
_.elementStyles = [], _.shadowRootOptions = { mode: "open" }, _[p("elementProperties")] = /* @__PURE__ */ new Map(), _[p("finalized")] = /* @__PURE__ */ new Map(), ae?.({ ReactiveElement: _ }), (f.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/lit-html/lit-html.js
var v = globalThis, oe = (e) => e, y = v.trustedTypes, b = y ? y.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, se = "$lit$", x = `lit$${Math.random().toFixed(9).slice(2)}$`, S = "?" + x, ce = `<${S}>`, C = document, w = () => C.createComment(""), T = (e) => e === null || typeof e != "object" && typeof e != "function", E = Array.isArray, le = (e) => E(e) || typeof e?.[Symbol.iterator] == "function", D = "[ 	\n\f\r]", O = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, k = /-->/g, A = />/g, j = RegExp(`>|${D}(?:([^\\s"'>=/]+)(${D}*=${D}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), M = /'/g, N = /"/g, P = /^(?:script|style|textarea|title)$/i, ue = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), F = ue(1), I = ue(2), L = Symbol.for("lit-noChange"), R = Symbol.for("lit-nothing"), de = /* @__PURE__ */ new WeakMap(), z = C.createTreeWalker(C, 129);
function fe(e, t) {
	if (!E(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return b === void 0 ? t : b.createHTML(t);
}
var pe = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = O;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === O ? c[1] === "!--" ? o = k : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = j) : (P.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = j) : o = A : o === j ? c[0] === ">" ? (o = i ?? O, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? j : c[3] === "\"" ? N : M) : o === N || o === M ? o = j : o === k || o === A ? o = O : (o = j, i = void 0);
		let d = o === j && e[t + 1].startsWith("/>") ? " " : "";
		a += o === O ? n + ce : l >= 0 ? (r.push(s), n.slice(0, l) + se + n.slice(l) + x + d) : n + x + (l === -2 ? t : d);
	}
	return [fe(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, B = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = pe(t, n);
		if (this.el = e.createElement(l, r), z.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = z.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(se)) {
					let t = u[o++], n = i.getAttribute(e).split(x), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? he : r[1] === "?" ? ge : r[1] === "@" ? _e : U
					}), i.removeAttribute(e);
				} else e.startsWith(x) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (P.test(i.tagName)) {
					let e = i.textContent.split(x), t = e.length - 1;
					if (t > 0) {
						i.textContent = y ? y.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], w()), z.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], w());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === S) c.push({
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
		let n = C.createElement("template");
		return n.innerHTML = e, n;
	}
};
function V(e, t, n = e, r) {
	if (t === L) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = T(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = V(e, i._$AS(e, t.values), i, r)), t;
}
var me = class {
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
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? C).importNode(t, !0);
		z.currentNode = r;
		let i = z.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new H(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new ve(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = z.nextNode(), a++);
		}
		return z.currentNode = C, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, H = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = R, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
		e = V(this, e, t), T(e) ? e === R || e == null || e === "" ? (this._$AH !== R && this._$AR(), this._$AH = R) : e !== this._$AH && e !== L && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? le(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== R && T(this._$AH) ? this._$AA.nextSibling.data = e : this.T(C.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = B.createElement(fe(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new me(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = de.get(e.strings);
		return t === void 0 && de.set(e.strings, t = new B(e)), t;
	}
	k(t) {
		E(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(w()), this.O(w()), this, this.options)) : r = n[i], r._$AI(a), i++;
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
}, U = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = R, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = R;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = V(this, e, t, 0), a = !T(e) || e !== this._$AH && e !== L, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = V(this, r[n + o], t, o), s === L && (s = this._$AH[o]), a ||= !T(s) || s !== this._$AH[o], s === R ? e = R : e !== R && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === R ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, he = class extends U {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === R ? void 0 : e;
	}
}, ge = class extends U {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== R);
	}
}, _e = class extends U {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = V(this, e, t, 0) ?? R) === L) return;
		let n = this._$AH, r = e === R && n !== R || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== R && (n === R || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, ve = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		V(this, e);
	}
};
(0, v.litHtmlPolyfillSupport)?.(B, H), (v.litHtmlVersions ??= []).push("3.3.3");
var ye = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new H(t.insertBefore(w(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, W = globalThis, G = class extends _ {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = ye(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return L;
	}
};
G._$litElement$ = !0, G.finalized = !0, W.litElementHydrateSupport?.({ LitElement: G }), (0, W.litElementPolyfillSupport)?.({ LitElement: G }), (W.litElementVersions ??= []).push("4.2.2");
// node_modules/@lit/reactive-element/decorators/property.js
var be = {
	attribute: !0,
	type: String,
	converter: m,
	reflect: !1,
	hasChanged: h
}, xe = (e = be, t, n) => {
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
function K(e) {
	return (t, n) => typeof n == "object" ? xe(e, t, n) : ((e, t, n) => {
		let r = t.hasOwnProperty(n);
		return t.constructor.createProperty(n, e), r ? Object.getOwnPropertyDescriptor(t, n) : void 0;
	})(e, t, n);
}
// node_modules/@lit/reactive-element/decorators/state.js
function q(e) {
	return K({
		...e,
		state: !0,
		attribute: !1
	});
}
var Se = [
	"plan",
	"start_now",
	"cancel"
], J = (e) => typeof e == "string" && e !== "" ? e : null;
function Ce(e, t) {
	let n = {};
	if (!t) return n;
	for (let r of Object.values(e.entities ?? {})) {
		if (r.platform !== "zephyr_control" || r.device_id !== t) continue;
		let e = Se.find((e) => e === r.translation_key);
		e && (n[e] = r.entity_id);
	}
	return n;
}
function we(e, t, n) {
	let r = n ? e.devices?.[n] : void 0, i = t.attributes;
	return {
		entityId: t.entity_id,
		name: r?.name_by_user || r?.name || J(i.friendly_name) || t.entity_id,
		kind: r?.model ?? null,
		state: t.state,
		reason: J(i.reason),
		plannedStart: J(i.planned_start),
		plannedFinish: J(i.planned_finish),
		deadline: J(i.deadline),
		startedAt: J(i.started_at),
		shadow: i.mode === "shadow",
		buttons: Ce(e, n)
	};
}
function Te(e) {
	let t = [];
	for (let n of Object.values(e.entities ?? {})) {
		if (n.platform !== "zephyr_control" || n.translation_key !== "appliance_state") continue;
		let r = e.states[n.entity_id];
		r && t.push(we(e, r, n.device_id));
	}
	return t.sort((e, t) => e.name.localeCompare(t.name));
}
function Y(e) {
	for (let t of Object.values(e.entities ?? {})) if (t.platform === "zephyr_control" && t.translation_key === "zephyr_link") return e.states[t.entity_id] ?? null;
	return null;
}
function Ee(e) {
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
function De(e) {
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
function Oe(e, t) {
	if (!e) return null;
	let n = Date.parse(e);
	return Number.isNaN(n) || n <= t ? null : Math.ceil((n - t) / 6e4);
}
var ke = /* @__PURE__ */ new Set([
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
function Ae(e) {
	if (!e) return null;
	let t = e.split(":").map((e) => e.trim());
	for (let e of t.reverse()) if (ke.has(e)) return e;
	return null;
}
// src/define.ts
function je(e) {
	return (t) => (customElements.get(e) || customElements.define(e, t), t);
}
// src/i18n.ts
var Me = {
	nl: {
		title: "ZEPHYR Control",
		tabs: {
			appliances: "Apparaten",
			charger: "Laadpaal",
			later: "(later)"
		},
		link: {
			ok: "Verbonden met ZEPHYR",
			missing: "ZEPHYR is niet geïnstalleerd of niet geladen.",
			too_old: "ZEPHYR is te oud voor deze versie van Control. Werk ZEPHYR bij.",
			unsupported: "Deze versie van Control kent de versie van ZEPHYR niet. Werk ZEPHYR Control bij.",
			error: "Geen verbinding met ZEPHYR."
		},
		loading: "Laden…",
		add: "Apparaat toevoegen: Instellingen → Apparaten en diensten → ZEPHYR Control",
		empty: "Nog geen apparaten.",
		label: {
			start: "Start",
			planned_start: "Geplande start",
			finish: "Klaar",
			started: "Gestart"
		},
		button: {
			plan: "Plannen",
			replan: "Opnieuw plannen",
			start_now: "Nu starten",
			cancel: "Annuleren",
			failed: "Lukte niet: {error}"
		},
		shadow: "Schaduw: toont alleen, start niets.",
		left: "Nog {minutes} min, daarna wordt de start overgeslagen.",
		reason: {
			remote_start_off: "Op afstand starten staat uit. Zet het aan op het apparaat; Control start hem dan meteen.",
			door_open: "De deur staat open. Doe hem dicht; Control start hem dan meteen.",
			unavailable: "Het apparaat is niet bereikbaar.",
			start_unavailable: "Het apparaat kan nu niet op afstand gestart worden.",
			start_refused: "Het apparaat weigerde de start; Control probeert het opnieuw.",
			unconfirmed: "Gestart, maar Control zag nog geen vermogen of status.",
			not_ready: "Het apparaat was niet op tijd klaar om te starten.",
			too_late: "De start kwam te laat.",
			not_running: "Het apparaat draaide niet na de start."
		}
	},
	en: {
		title: "ZEPHYR Control",
		tabs: {
			appliances: "Appliances",
			charger: "Charger",
			later: "(later)"
		},
		link: {
			ok: "Connected to ZEPHYR",
			missing: "ZEPHYR is not installed or not loaded.",
			too_old: "ZEPHYR is too old for this version of Control. Update ZEPHYR.",
			unsupported: "This version of Control does not know ZEPHYR's version. Update ZEPHYR Control.",
			error: "No connection with ZEPHYR."
		},
		loading: "Loading…",
		add: "Add an appliance: Settings → Devices & services → ZEPHYR Control",
		empty: "No appliances yet.",
		label: {
			start: "Start",
			planned_start: "Planned start",
			finish: "Ready",
			started: "Started"
		},
		button: {
			plan: "Plan",
			replan: "Plan again",
			start_now: "Start now",
			cancel: "Cancel",
			failed: "Did not work: {error}"
		},
		shadow: "Shadow: shows only, starts nothing.",
		left: "{minutes} min left, then the start is skipped.",
		reason: {
			remote_start_off: "Remote start is off. Turn it on at the appliance; Control then starts it right away.",
			door_open: "The door is open. Close it; Control then starts it right away.",
			unavailable: "The appliance cannot be reached.",
			start_unavailable: "The appliance cannot be started remotely right now.",
			start_refused: "The appliance refused the start; Control tries again.",
			unconfirmed: "Started, but Control saw no power or status yet.",
			not_ready: "The appliance was not ready in time.",
			too_late: "The start came too late.",
			not_running: "The appliance did not run after the start."
		}
	}
};
function Ne(e) {
	return e?.toLowerCase().startsWith("nl") ? "nl" : "en";
}
function X(e, t, n = {}) {
	let r = (e) => {
		let n = e;
		for (let e of t.split(".")) {
			if (typeof n != "object" || !n) return;
			n = n[e];
		}
		return typeof n == "string" ? n : void 0;
	};
	return (r(Me[e]) ?? r(Me.en) ?? t).replace(/\{(\w+)\}/g, (e, t) => t in n ? String(n[t]) : e);
}
// src/theme.ts
var Pe = o`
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
    --z-good-bg: #163b33;
    --z-good-text: #9fe3cf;
    --z-bad-bg: #3d1a1a;
    --z-bad-text: #f5b4b4;
  }
`;
// \0@oxc-project+runtime@0.161.0/helpers/esm/decorate.js
function Z(e, t, n, r) {
	var i = arguments.length, a = i < 3 ? t : r === null ? r = Object.getOwnPropertyDescriptor(t, n) : r, o;
	if (typeof Reflect == "object" && typeof Reflect.decorate == "function") a = Reflect.decorate(e, t, n, r);
	else for (var s = e.length - 1; s >= 0; s--) (o = e[s]) && (a = (i < 3 ? o(a) : i > 3 ? o(t, n, a) : o(t, n)) || a);
	return i > 3 && a && Object.defineProperty(t, n, a), a;
}
// src/zephyr-control-panel.ts
function Q(e, t) {
	if (!e) return null;
	let n = new Date(e);
	if (Number.isNaN(n.getTime())) return null;
	let r = n.toDateString() === (/* @__PURE__ */ new Date()).toDateString();
	return new Intl.DateTimeFormat(t, {
		...r ? {} : { weekday: "short" },
		hour: "2-digit",
		minute: "2-digit"
	}).format(n);
}
function Fe(e) {
	return F`<svg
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
    ${e === "dishwasher" ? I`<path d="M4 8h16"/><circle cx="8" cy="5.5" r="0.6"/><path d="M8 13h8M8 16h8"/>` : e === "dryer" ? I`<circle cx="12" cy="13" r="5"/><path d="M9.5 13a2.5 2.5 0 0 1 5 0"/>` : I`<circle cx="12" cy="13" r="5"/><circle cx="8" cy="5.5" r="0.6"/>`}
  </svg>`;
}
var $ = class extends G {
	constructor(...e) {
		super(...e), this.narrow = !1, this.busy = "", this.error = null;
	}
	get language() {
		return Ne(this.hass?.locale?.language ?? this.hass?.language);
	}
	updated() {
		this.toggleAttribute("dark", !!this.hass?.themes?.darkMode);
	}
	render() {
		let e = this.language, t = this.hass ? Y(this.hass) : null;
		return F`
      <header>
        <ha-menu-button
          .hass=${this.hass}
          .narrow=${this.narrow}
        ></ha-menu-button>
        <h1>${X(e, "title")}</h1>
        <nav>
          <span class="tab on">${X(e, "tabs.appliances")}</span>
          <span class="tab off"
            >${X(e, "tabs.charger")}
            <small>${X(e, "tabs.later")}</small></span
          >
        </nav>
        ${t?.state === "ok" ? F`<span class="link" title=${X(e, "link.ok")}
              ><span class="dot"></span
              ><span class="link-text">${X(e, "link.ok")}</span></span
            >` : R}
      </header>
      <main>
        ${this.hass ? this.body(this.hass, e) : X(e, "loading")}
      </main>
    `;
	}
	body(e, t) {
		let n = Y(e), r = Te(e);
		return F`
      ${n && n.state !== "ok" && n.state !== "unavailable" ? F`<div class="note bad">${X(t, `link.${n.state}`)}</div>` : R}
      ${r.map((n) => this.card(e, t, n))}
      <div class="add">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
        <span
          >${r.length ? R : F`${X(t, "empty")} `}${X(t, "add")}</span
        >
      </div>
    `;
	}
	card(e, t, n) {
		let r = e.locale?.language ?? e.language ?? t, i = e.states[n.entityId], a = i && e.formatEntityState ? e.formatEntityState(i) : n.state, o = Q(n.plannedStart, r), s = Q(n.plannedFinish, r), c = Q(n.startedAt, r), l = Ae(n.reason), u = n.state === "waiting" ? Oe(n.deadline, Date.now()) : null, d = [
			"planned",
			"waiting",
			"starting",
			"shadow"
		].includes(n.state);
		return F`
      <section class="card">
        <div class="head">
          ${Fe(n.kind)}
          <h2>${n.name}</h2>
          <span class="chip ${Ee(n.state)}">${a}</span>
        </div>
        ${l && [
			"waiting",
			"failed",
			"running"
		].includes(n.state) ? F`<div class="note ${n.state === "failed" ? "bad" : "warn"}">
              ${X(t, `reason.${l}`)}${u === null ? R : F` ${X(t, "left", { minutes: u })}`}
            </div>` : R}
        ${n.shadow ? F`<div class="muted">${X(t, "shadow")}</div>` : R}
        ${d && o ? F`<div class="stats">
              ${this.stat(X(t, n.state === "planned" ? "label.start" : "label.planned_start"), o)}
              ${s ? this.stat(X(t, "label.finish"), s) : R}
            </div>` : R}
        ${n.state === "running" && c ? F`<div class="stats">
              ${this.stat(X(t, "label.started"), c)}
              ${s ? this.stat(X(t, "label.finish"), s) : R}
            </div>` : R}
        ${this.buttons(e, t, n)}
        ${this.error?.entityId === n.entityId ? F`<div class="note bad">
              ${X(t, "button.failed", { error: this.error.text })}
            </div>` : R}
      </section>
    `;
	}
	stat(e, t) {
		return F`<div class="stat">
      <span class="muted small">${e}</span><span class="value">${t}</span>
    </div>`;
	}
	buttons(e, t, n) {
		let r = De(n.state).filter((e) => n.buttons[e]);
		return r.length ? F`<div class="actions">
      ${r.map((r) => {
			let i = r === "plan" && n.state === "planned" ? X(t, "button.replan") : X(t, `button.${r}`);
			return F`<button
          class=${r === "cancel" ? "quiet" : r === "plan" && n.state !== "planned" ? "main" : ""}
          ?disabled=${this.busy !== ""}
          @click=${() => this.press(e, n, r)}
        >
          ${i}
        </button>`;
		})}
    </div>` : F``;
	}
	async press(e, t, n) {
		let r = t.buttons[n];
		if (r && e.callService) {
			this.busy = r, this.error = null;
			try {
				await e.callService("button", "press", { entity_id: r });
			} catch (e) {
				let n = e && typeof e == "object" && "message" in e ? String(e.message) : String(e);
				this.error = {
					entityId: t.entityId,
					text: n
				};
			} finally {
				this.busy = "";
			}
		}
	}
	static {
		this.styles = [Pe, o`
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
        padding: 8px 14px;
        border-radius: 999px;
      }
      .tab.on {
        background: var(--z-track);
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
      h2 {
        margin: 0;
        flex: 1;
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
        font-size: 12px;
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
      .add {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px 18px;
        border: 1px dashed var(--z-border);
        border-radius: 12px;
        color: var(--z-muted);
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
Z([K({ attribute: !1 })], $.prototype, "hass", void 0), Z([K({ type: Boolean })], $.prototype, "narrow", void 0), Z([q()], $.prototype, "busy", void 0), Z([q()], $.prototype, "error", void 0), $ = Z([je("zephyr-control-panel")], $);
export { $ as ZephyrControlPanel };
