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
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: f, getOwnPropertySymbols: p, getPrototypeOf: m } = Object, h = globalThis, g = h.trustedTypes, ee = g ? g.emptyScript : "", te = h.reactiveElementPolyfillSupport, _ = (e, t) => e, v = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? ee : null;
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
}, y = (e, t) => !l(e, t), ne = {
	attribute: !0,
	type: String,
	converter: v,
	reflect: !1,
	useDefault: !1,
	hasChanged: y
};
Symbol.metadata ??= Symbol("metadata"), h.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var b = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = ne) {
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
		return this.elementProperties.get(e) ?? ne;
	}
	static _$Ei() {
		if (this.hasOwnProperty(_("elementProperties"))) return;
		let e = m(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(_("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(_("properties"))) {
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
			let i = (n.converter?.toAttribute === void 0 ? v : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? v : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? y)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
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
b.elementStyles = [], b.shadowRootOptions = { mode: "open" }, b[_("elementProperties")] = /* @__PURE__ */ new Map(), b[_("finalized")] = /* @__PURE__ */ new Map(), te?.({ ReactiveElement: b }), (h.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/lit-html/lit-html.js
var x = globalThis, re = (e) => e, S = x.trustedTypes, C = S ? S.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, ie = "$lit$", w = `lit$${Math.random().toFixed(9).slice(2)}$`, ae = "?" + w, oe = `<${ae}>`, T = document, E = () => T.createComment(""), D = (e) => e === null || typeof e != "object" && typeof e != "function", O = Array.isArray, se = (e) => O(e) || typeof e?.[Symbol.iterator] == "function", k = "[ 	\n\f\r]", A = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, ce = /-->/g, le = />/g, j = RegExp(`>|${k}(?:([^\\s"'>=/]+)(${k}*=${k}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), ue = /'/g, de = /"/g, fe = /^(?:script|style|textarea|title)$/i, pe = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), M = pe(1), N = pe(2), P = Symbol.for("lit-noChange"), F = Symbol.for("lit-nothing"), me = /* @__PURE__ */ new WeakMap(), I = T.createTreeWalker(T, 129);
function he(e, t) {
	if (!O(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return C === void 0 ? t : C.createHTML(t);
}
var ge = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = A;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === A ? c[1] === "!--" ? o = ce : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = j) : (fe.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = j) : o = le : o === j ? c[0] === ">" ? (o = i ?? A, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? j : c[3] === "\"" ? de : ue) : o === de || o === ue ? o = j : o === ce || o === le ? o = A : (o = j, i = void 0);
		let d = o === j && e[t + 1].startsWith("/>") ? " " : "";
		a += o === A ? n + oe : l >= 0 ? (r.push(s), n.slice(0, l) + ie + n.slice(l) + w + d) : n + w + (l === -2 ? t : d);
	}
	return [he(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, L = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = ge(t, n);
		if (this.el = e.createElement(l, r), I.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = I.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(ie)) {
					let t = u[o++], n = i.getAttribute(e).split(w), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? ve : r[1] === "?" ? ye : r[1] === "@" ? be : B
					}), i.removeAttribute(e);
				} else e.startsWith(w) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (fe.test(i.tagName)) {
					let e = i.textContent.split(w), t = e.length - 1;
					if (t > 0) {
						i.textContent = S ? S.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], E()), I.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], E());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === ae) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(w, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += w.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = T.createElement("template");
		return n.innerHTML = e, n;
	}
};
function R(e, t, n = e, r) {
	if (t === P) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = D(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = R(e, i._$AS(e, t.values), i, r)), t;
}
var _e = class {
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
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? T).importNode(t, !0);
		I.currentNode = r;
		let i = I.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new z(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new xe(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = I.nextNode(), a++);
		}
		return I.currentNode = T, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, z = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = F, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
		e = R(this, e, t), D(e) ? e === F || e == null || e === "" ? (this._$AH !== F && this._$AR(), this._$AH = F) : e !== this._$AH && e !== P && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? se(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== F && D(this._$AH) ? this._$AA.nextSibling.data = e : this.T(T.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = L.createElement(he(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new _e(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = me.get(e.strings);
		return t === void 0 && me.set(e.strings, t = new L(e)), t;
	}
	k(t) {
		O(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(E()), this.O(E()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = re(e).nextSibling;
			re(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, B = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = F, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = F;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = R(this, e, t, 0), a = !D(e) || e !== this._$AH && e !== P, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = R(this, r[n + o], t, o), s === P && (s = this._$AH[o]), a ||= !D(s) || s !== this._$AH[o], s === F ? e = F : e !== F && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === F ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, ve = class extends B {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === F ? void 0 : e;
	}
}, ye = class extends B {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== F);
	}
}, be = class extends B {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = R(this, e, t, 0) ?? F) === P) return;
		let n = this._$AH, r = e === F && n !== F || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== F && (n === F || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, xe = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		R(this, e);
	}
};
(0, x.litHtmlPolyfillSupport)?.(L, z), (x.litHtmlVersions ??= []).push("3.3.3");
var Se = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new z(t.insertBefore(E(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, V = globalThis, H = class extends b {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Se(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return P;
	}
};
H._$litElement$ = !0, H.finalized = !0, V.litElementHydrateSupport?.({ LitElement: H }), (0, V.litElementPolyfillSupport)?.({ LitElement: H }), (V.litElementVersions ??= []).push("4.2.2");
// node_modules/@lit/reactive-element/decorators/property.js
var Ce = {
	attribute: !0,
	type: String,
	converter: v,
	reflect: !1,
	hasChanged: y
}, we = (e = Ce, t, n) => {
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
function U(e) {
	return (t, n) => typeof n == "object" ? we(e, t, n) : ((e, t, n) => {
		let r = t.hasOwnProperty(n);
		return t.constructor.createProperty(n, e), r ? Object.getOwnPropertyDescriptor(t, n) : void 0;
	})(e, t, n);
}
// node_modules/@lit/reactive-element/decorators/state.js
function W(e) {
	return U({
		...e,
		state: !0,
		attribute: !1
	});
}
// src/appliances.ts
function Te(e) {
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
function Ee(e) {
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
function De(e, t) {
	if (!e) return null;
	let n = Date.parse(e);
	return Number.isNaN(n) || n <= t ? null : Math.ceil((n - t) / 6e4);
}
var Oe = /* @__PURE__ */ new Set([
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
function ke(e) {
	if (!e) return null;
	let t = e.split(":").map((e) => e.trim());
	for (let e of t.reverse()) if (Oe.has(e)) return e;
	return null;
}
// src/api.ts
function Ae(e) {
	return e && typeof e == "object" && "code" in e ? String(e.code) : null;
}
function G(e) {
	return e && typeof e == "object" && "message" in e ? String(e.message) : String(e);
}
// src/bar.ts
var je = (e) => Math.min(1, Math.max(0, e));
function Me(e, t) {
	let n = /^(\d{1,2}):(\d{2})/.exec(e);
	if (!n) return null;
	let r = new Date(t);
	return r.setHours(Number(n[1]), Number(n[2]), 0, 0), r.getTime() < t && r.setDate(r.getDate() + 1), r.getTime();
}
function Ne(e, t, n, r, i, a, o) {
	let s = Date.parse(e), c = Date.parse(t);
	if (Number.isNaN(s) || Number.isNaN(c) || c <= s) return null;
	let l = (e) => (e - s) / (c - s), u = (e, t) => {
		let n = e ? Date.parse(e) : NaN, r = t ? Date.parse(t) : NaN;
		return Number.isNaN(n) || Number.isNaN(r) || r <= s || n >= c ? null : {
			from: je(l(n)),
			to: je(l(r))
		};
	}, d = u(n, r), f = d ? null : u(i, a);
	if (!d && !f) return null;
	let p = o ? Me(o, s) : null, m = p !== null && p <= c ? l(p) : null, h = [], g = new Date(s);
	g.setMinutes(0, 0, 0), g.setHours(Math.ceil((g.getHours() + 1) / 6) * 6);
	for (let e = g.getTime(); e < c; e += 216e5) {
		let t = l(e);
		t > .08 && t < .92 && h.push({
			at: t,
			ms: e
		});
	}
	return {
		span: d ?? f,
		window: !d,
		goal: m,
		ticks: h
	};
}
// src/define.ts
function Pe(e) {
	return (t) => (customElements.get(e) || customElements.define(e, t), t);
}
// src/format.ts
function K(e, t, n = Date.now()) {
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
function Fe(e, t) {
	return new Intl.DateTimeFormat(t, {
		hour: "2-digit",
		minute: "2-digit"
	}).format(new Date(e));
}
function Ie(e, t, n) {
	return new Intl.NumberFormat(t, {
		minimumFractionDigits: n,
		maximumFractionDigits: n
	}).format(e);
}
function q(e, t) {
	let n = new Intl.NumberFormat(t, {
		style: "currency",
		currency: "EUR",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	}).format(Math.abs(e));
	return e < 0 ? "−" + n : n;
}
// src/i18n.ts
var Le = {
	nl: {
		title: "Zephyr Control",
		tabs: {
			appliances: "Apparaten",
			charger: "Laadpaal",
			later: "(later)"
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
		add: "Apparaat toevoegen: Instellingen → Apparaten en diensten → ZEPHYR Control",
		empty: "Nog geen apparaten.",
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
		failed: "Lukte niet: {error}"
	},
	en: {
		title: "Zephyr Control",
		tabs: {
			appliances: "Appliances",
			charger: "Charger",
			later: "(later)"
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
		add: "Add an appliance: Settings → Devices & services → ZEPHYR Control",
		empty: "No appliances yet.",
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
		failed: "Did not work: {error}"
	}
};
function Re(e) {
	return e?.toLowerCase().startsWith("nl") ? "nl" : "en";
}
function J(e, t, n = {}) {
	let r = (e) => {
		let n = e;
		for (let e of t.split(".")) {
			if (typeof n != "object" || !n) return;
			n = n[e];
		}
		return typeof n == "string" ? n : void 0;
	};
	return (r(Le[e]) ?? r(Le.en) ?? t).replace(/\{(\w+)\}/g, (e, t) => t in n ? String(n[t]) : e);
}
// src/theme.ts
var ze = o`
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
    --z-good-bg: #163b33;
    --z-good-text: #9fe3cf;
    --z-bad-bg: #3d1a1a;
    --z-bad-text: #f5b4b4;
  }
`;
// \0@oxc-project+runtime@0.161.0/helpers/esm/decorate.js
function Y(e, t, n, r) {
	var i = arguments.length, a = i < 3 ? t : r === null ? r = Object.getOwnPropertyDescriptor(t, n) : r, o;
	if (typeof Reflect == "object" && typeof Reflect.decorate == "function") a = Reflect.decorate(e, t, n, r);
	else for (var s = e.length - 1; s >= 0; s--) (o = e[s]) && (a = (i < 3 ? o(a) : i > 3 ? o(t, n, a) : o(t, n)) || a);
	return i > 3 && a && Object.defineProperty(t, n, a), a;
}
// src/dialog.ts
var X = class extends H {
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
				this.preview = Ae(t) === "preview_unsupported" ? { kind: "none" } : {
					kind: "error",
					text: G(t)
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
			this.error = J(this.language, "failed", { error: G(e) });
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
		return t ? M`
      <div class="scrim" @click=${this.close}></div>
      <div class="box" role="dialog" aria-modal="true" aria-labelledby="title">
        <h2 id="title">${J(e, "dialog.title", { name: t.name })}</h2>
        <div class="two">
          <label
            >${J(e, "dialog.earliest")}
            <input
              type="time"
              .value=${this.earliest}
              placeholder=${J(e, "dialog.earliest_now")}
              @change=${(e) => {
			this.earliest = e.target.value, this.ask();
		}}
          /></label>
          <label
            >${J(e, "dialog.done_by")}
            <input
              type="time"
              .value=${this.doneBy}
              @change=${(e) => {
			this.doneBy = e.target.value, this.ask();
		}}
          /></label>
        </div>
        <label
          >${J(e, "dialog.runs")}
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
		].map((n) => M`<option value=${n} ?selected=${n === this.runs}>
                  ${J(e, "dialog.run_n", { n })}${n === 1 ? this.learned(t) : ""}
                </option>`)}
          </select>
        </label>
        ${this.proposal()}
        ${this.error ? M`<div class="note bad">${this.error}</div>` : F}
        <div class="actions">
          <button class="quiet" @click=${this.close}>
            ${J(e, "dialog.cancel")}
          </button>
          <button class="main" ?disabled=${this.busy} @click=${this.plan}>
            ${J(e, "dialog.plan")}
          </button>
        </div>
      </div>
    ` : M``;
	}
	learned(e) {
		let t = e.profile;
		if (!t) return "";
		let n = [];
		return t.duration_min !== null && n.push(J(this.language, "dialog.minutes", { n: t.duration_min })), t.energy_kwh !== null && n.push(J(this.language, "dialog.kwh", { n: Ie(t.energy_kwh, this.locale, 1) })), n.length ? ` (${J(this.language, "dialog.learned", { what: n.join(", ") })})` : "";
	}
	proposal() {
		let e = this.language, t = this.preview;
		if (t.kind === "none") return F;
		if (t.kind === "asking") return M`<div class="proposal muted">${J(e, "dialog.asking")}</div>`;
		if (t.kind === "error") return M`<div class="note bad">${J(e, "failed", { error: t.text })}</div>`;
		let n = t.preview, r = K(n.start, this.locale), i = K(n.finish, this.locale), a = n.cost_eur !== null && n.cost_now_eur !== null && n.cost_now_eur > n.cost_eur ? n.cost_now_eur - n.cost_eur : null, o = [];
		return n.solar_share !== null && n.solar_share >= .05 && o.push(J(e, "dialog.solar", { pct: Math.round(n.solar_share * 100) })), a !== null && o.push(J(e, "dialog.cheaper", { amount: q(a, this.locale) })), M`<div class="proposal">
      <span class="muted small">${J(e, "dialog.proposal")}</span>
      <div class="stats">
        ${r ? Z(J(e, "label.start"), r) : F}
        ${i ? Z(J(e, "label.finish"), i) : F}
        ${n.cost_eur === null ? F : Z(J(e, "label.cost"), q(n.cost_eur, this.locale))}
      </div>
      ${!n.reachable && this.doneBy ? M`<span class="warn-text"
            >${J(e, "dialog.unreachable", { time: this.doneBy })}</span
          >` : o.length ? M`<span class="good-text">${o.join("; ")}.</span>` : F}
    </div>`;
	}
	static {
		this.styles = [ze, o`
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
Y([U({ attribute: !1 })], X.prototype, "hass", void 0), Y([U({ attribute: !1 })], X.prototype, "appliance", void 0), Y([U({ attribute: !1 })], X.prototype, "language", void 0), Y([U({
	type: Boolean,
	reflect: !0
})], X.prototype, "dark", void 0), Y([W()], X.prototype, "earliest", void 0), Y([W()], X.prototype, "doneBy", void 0), Y([W()], X.prototype, "runs", void 0), Y([W()], X.prototype, "preview", void 0), Y([W()], X.prototype, "busy", void 0), Y([W()], X.prototype, "error", void 0), X = Y([Pe("zephyr-control-plan-dialog")], X);
function Z(e, t) {
	return M`<div class="stat">
    <span class="muted small">${e}</span><span class="value">${t}</span>
  </div>`;
}
// src/zephyr-control-panel.ts
var Be = 6e4, Ve = 2e3, He = 1e4;
function Ue(e) {
	return M`<svg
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
    ${e === "dishwasher" ? N`<path d="M4 8h16"/><circle cx="8" cy="5.5" r="0.6"/><path d="M8 13h8M8 16h8"/>` : e === "dryer" ? N`<circle cx="12" cy="13" r="5"/><path d="M9.5 13a2.5 2.5 0 0 1 5 0"/>` : N`<circle cx="12" cy="13" r="5"/><circle cx="8" cy="5.5" r="0.6"/>`}
  </svg>`;
}
function Q(e, t, n = !1) {
	return M`<div class="stat">
    <span class="muted small">${e}</span
    ><span class="value ${n ? "muted" : ""}">${t}</span>
  </div>`;
}
var $ = class extends H {
	constructor(...e) {
		super(...e), this.narrow = !1, this.data = null, this.status = "loading", this.busy = "", this.error = null, this.planning = null, this.subscribing = !1, this.since = null;
	}
	get language() {
		return Re(this.hass?.locale?.language ?? this.hass?.language);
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
				let n = t - this.since < Be;
				this.status = Ae(e) === "not_loaded" && !n ? "not_loaded" : "reloading", this.retry = window.setTimeout(() => {
					this.retry = void 0, this.subscribe();
				}, n ? Ve : He);
			} finally {
				this.subscribing = !1;
			}
		}
	}
	render() {
		let e = this.language, t = this.data?.link.state, n = this.data?.appliances.find((e) => e.id === this.planning);
		return M`
      <header>
        <ha-menu-button
          .hass=${this.hass}
          .narrow=${this.narrow}
        ></ha-menu-button>
        <h1>${J(e, "title")}</h1>
        <nav>
          <span class="tab on">${J(e, "tabs.appliances")}</span>
          <span class="tab off"
            >${J(e, "tabs.charger")}
            <small>${J(e, "tabs.later")}</small></span
          >
        </nav>
        ${t === "ok" ? M`<span class="link" title=${J(e, "link.ok")}
              ><span class="dot"></span
              ><span class="link-text">${J(e, "link.ok")}</span></span
            >` : F}
      </header>
      <main>${this.body(e)}</main>
      ${n ? M`<zephyr-control-plan-dialog
            .hass=${this.hass}
            .appliance=${n}
            .language=${e}
            ?dark=${!!this.hass?.themes?.darkMode}
            @closed=${() => this.planning = null}
          ></zephyr-control-plan-dialog>` : F}
    `;
	}
	body(e) {
		let t = this.data;
		if (!t) {
			let t = this.status === "not_loaded" ? J(e, "not_loaded") : this.status === "reloading" ? J(e, "reloading") : J(e, "loading");
			return M`<div class="note ${this.status === "not_loaded" ? "bad" : ""}">
        ${t}
      </div>`;
		}
		return M`
      ${this.status === "reloading" ? M`<div class="note">${J(e, "reloading")}</div>` : F}
      ${t.link.state === "ok" ? F : M`<div class="note bad">${J(e, `link.${t.link.state}`)}</div>`}
      ${t.appliances.map((n) => this.card(e, t, n))}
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
          >${t.appliances.length ? F : M`${J(e, "empty")} `}${J(e, "add")}</span
        >
      </div>
    `;
	}
	card(e, t, n) {
		let r = this.locale, i = ke(n.reason), a = n.state === "waiting" ? De(n.start_deadline, Date.now()) : null, o = [
			"planned",
			"waiting",
			"starting",
			"shadow"
		].includes(n.state), s = n.done_by && (o || n.state === "idle") ? J(e, "sub.done_by", { time: n.done_by }) : n.last_finished ? J(e, "sub.last_finished", { time: K(n.last_finished, r) ?? "" }) : n.done_by ? J(e, "sub.done_by", { time: n.done_by }) : null, c = o ? Ne(t.now, t.horizon_end, n.planned_start, n.planned_finish, n.window_start, n.window_end, n.done_by) : null;
		return M`
      <section class="card">
        <div class="head">
          ${Ue(n.kind)}
          <div class="title">
            <h2>${n.name}</h2>
            ${s ? M`<span class="muted small">${s}</span>` : F}
          </div>
          <span class="chip ${Te(n.state)}">${J(e, `state.${n.state}`)}</span>
        </div>
        ${i && [
			"waiting",
			"failed",
			"running"
		].includes(n.state) ? M`<div class="note ${n.state === "failed" ? "bad" : "warn"}">
              ${J(e, `reason.${i}`)}${a === null ? F : M` ${J(e, "left", { minutes: a })}`}
            </div>` : F}
        ${n.mode === "shadow" ? M`<div class="muted">${J(e, "shadow")}</div>` : F}
        ${this.stats(e, n, o)}
        ${c ? M`<div class="bar-wrap" aria-hidden="true">
              <div class="bar">
                <div
                  class="span ${c.window ? "window" : ""}"
                  style="left:${c.span.from * 100}%;width:${Math.max(.8, (c.span.to - c.span.from) * 100)}%"
                ></div>
                <div class="mark now"></div>
                ${c.goal === null ? F : M`<div class="mark goal" style="left:${c.goal * 100}%"></div>`}
              </div>
              <div class="ticks">
                <span style="left:0">${J(e, "label.now")}</span>
                ${c.ticks.map((e) => M`<span style="left:${e.at * 100}%" class="mid"
                      >${Fe(e.ms, r)}</span
                    >`)}
                <span style="right:0">${Fe(Date.parse(t.horizon_end), r)}</span>
              </div>
            </div>` : F}
        ${this.buttons(e, n)}
        ${this.error?.id === n.id ? M`<div class="note bad">
              ${J(e, "failed", { error: this.error.text })}
            </div>` : F}
      </section>
    `;
	}
	stats(e, t, n) {
		let r = this.locale, i = [];
		if (t.state === "running" || t.state === "done") {
			let n = K(t.started_at, r);
			n && i.push(Q(J(e, "label.started"), n));
		} else if (n) {
			let n = K(t.planned_start, r);
			if (n) i.push(Q(J(e, t.state === "planned" ? "label.start" : "label.planned_start"), n));
			else {
				let n = K(t.window_start, r), a = K(t.window_end, r);
				n && a && i.push(Q(J(e, "label.window"), J(e, "label.window_value", {
					from: n,
					to: a
				})));
			}
		}
		if (n || t.state === "running") {
			let n = K(t.planned_finish, r);
			n && i.push(Q(J(e, "label.finish"), n)), t.cost_eur !== null && i.push(Q(J(e, "label.cost"), q(t.cost_eur, r))), t.cost_now_eur !== null && t.state === "planned" && i.push(Q(J(e, "label.cost_now"), q(t.cost_now_eur, r), !0));
		}
		return i.length ? M`<div class="stats">${i}</div>` : F;
	}
	buttons(e, t) {
		let n = Ee(t.state);
		return n.length ? M`<div class="actions">
      ${n.map((n) => {
			let r = n === "plan" && t.state === "planned" ? J(e, "button.change") : J(e, `button.${n}`);
			return M`<button
          class=${n === "cancel" ? "quiet" : n === "plan" && t.state !== "planned" ? "main" : ""}
          ?disabled=${this.busy !== ""}
          @click=${() => this.act(t, n)}
        >
          ${r}
        </button>`;
		})}
    </div>` : F;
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
					text: G(t)
				};
			} finally {
				this.busy = "";
			}
		}
	}
	static {
		this.styles = [ze, o`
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
Y([U({ attribute: !1 })], $.prototype, "hass", void 0), Y([U({ type: Boolean })], $.prototype, "narrow", void 0), Y([W()], $.prototype, "data", void 0), Y([W()], $.prototype, "status", void 0), Y([W()], $.prototype, "busy", void 0), Y([W()], $.prototype, "error", void 0), Y([W()], $.prototype, "planning", void 0), $ = Y([Pe("zephyr-control-panel")], $);
export { $ as ZephyrControlPanel };
