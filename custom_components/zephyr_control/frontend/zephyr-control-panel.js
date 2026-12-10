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
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: f, getOwnPropertySymbols: ee, getPrototypeOf: te } = Object, p = globalThis, ne = p.trustedTypes, re = ne ? ne.emptyScript : "", ie = p.reactiveElementPolyfillSupport, ae = (e, t) => e, oe = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? re : null;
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
}, se = (e, t) => !l(e, t), ce = {
	attribute: !0,
	type: String,
	converter: oe,
	reflect: !1,
	useDefault: !1,
	hasChanged: se
};
Symbol.metadata ??= Symbol("metadata"), p.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var m = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = ce) {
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
		return this.elementProperties.get(e) ?? ce;
	}
	static _$Ei() {
		if (this.hasOwnProperty(ae("elementProperties"))) return;
		let e = te(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(ae("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(ae("properties"))) {
			let e = this.properties, t = [...f(e), ...ee(e)];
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
			let i = (n.converter?.toAttribute === void 0 ? oe : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? oe : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? se)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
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
m.elementStyles = [], m.shadowRootOptions = { mode: "open" }, m[ae("elementProperties")] = /* @__PURE__ */ new Map(), m[ae("finalized")] = /* @__PURE__ */ new Map(), ie?.({ ReactiveElement: m }), (p.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/lit-html/lit-html.js
var le = globalThis, ue = (e) => e, de = le.trustedTypes, fe = de ? de.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, pe = "$lit$", h = `lit$${Math.random().toFixed(9).slice(2)}$`, me = "?" + h, he = `<${me}>`, g = document, ge = () => g.createComment(""), _e = (e) => e === null || typeof e != "object" && typeof e != "function", ve = Array.isArray, ye = (e) => ve(e) || typeof e?.[Symbol.iterator] == "function", be = "[ 	\n\f\r]", xe = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, Se = /-->/g, Ce = />/g, _ = RegExp(`>|${be}(?:([^\\s"'>=/]+)(${be}*=${be}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), we = /'/g, Te = /"/g, Ee = /^(?:script|style|textarea|title)$/i, De = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), v = De(1), y = De(2), b = Symbol.for("lit-noChange"), x = Symbol.for("lit-nothing"), Oe = /* @__PURE__ */ new WeakMap(), S = g.createTreeWalker(g, 129);
function ke(e, t) {
	if (!ve(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return fe === void 0 ? t : fe.createHTML(t);
}
var Ae = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = xe;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === xe ? c[1] === "!--" ? o = Se : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = _) : (Ee.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = _) : o = Ce : o === _ ? c[0] === ">" ? (o = i ?? xe, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? _ : c[3] === "\"" ? Te : we) : o === Te || o === we ? o = _ : o === Se || o === Ce ? o = xe : (o = _, i = void 0);
		let d = o === _ && e[t + 1].startsWith("/>") ? " " : "";
		a += o === xe ? n + he : l >= 0 ? (r.push(s), n.slice(0, l) + pe + n.slice(l) + h + d) : n + h + (l === -2 ? t : d);
	}
	return [ke(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, je = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = Ae(t, n);
		if (this.el = e.createElement(l, r), S.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = S.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(pe)) {
					let t = u[o++], n = i.getAttribute(e).split(h), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? Fe : r[1] === "?" ? Ie : r[1] === "@" ? Le : Pe
					}), i.removeAttribute(e);
				} else e.startsWith(h) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (Ee.test(i.tagName)) {
					let e = i.textContent.split(h), t = e.length - 1;
					if (t > 0) {
						i.textContent = de ? de.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], ge()), S.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], ge());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === me) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(h, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += h.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = g.createElement("template");
		return n.innerHTML = e, n;
	}
};
function C(e, t, n = e, r) {
	if (t === b) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = _e(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = C(e, i._$AS(e, t.values), i, r)), t;
}
var Me = class {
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
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? g).importNode(t, !0);
		S.currentNode = r;
		let i = S.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new Ne(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new Re(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = S.nextNode(), a++);
		}
		return S.currentNode = g, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, Ne = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = x, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
		e = C(this, e, t), _e(e) ? e === x || e == null || e === "" ? (this._$AH !== x && this._$AR(), this._$AH = x) : e !== this._$AH && e !== b && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? ye(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== x && _e(this._$AH) ? this._$AA.nextSibling.data = e : this.T(g.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = je.createElement(ke(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new Me(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = Oe.get(e.strings);
		return t === void 0 && Oe.set(e.strings, t = new je(e)), t;
	}
	k(t) {
		ve(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(ge()), this.O(ge()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = ue(e).nextSibling;
			ue(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, Pe = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = x, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = x;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = C(this, e, t, 0), a = !_e(e) || e !== this._$AH && e !== b, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = C(this, r[n + o], t, o), s === b && (s = this._$AH[o]), a ||= !_e(s) || s !== this._$AH[o], s === x ? e = x : e !== x && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === x ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, Fe = class extends Pe {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === x ? void 0 : e;
	}
}, Ie = class extends Pe {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== x);
	}
}, Le = class extends Pe {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = C(this, e, t, 0) ?? x) === b) return;
		let n = this._$AH, r = e === x && n !== x || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== x && (n === x || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, Re = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		C(this, e);
	}
};
(0, le.litHtmlPolyfillSupport)?.(je, Ne), (le.litHtmlVersions ??= []).push("3.3.3");
var ze = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new Ne(t.insertBefore(ge(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, Be = globalThis, w = class extends m {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = ze(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return b;
	}
};
w._$litElement$ = !0, w.finalized = !0, Be.litElementHydrateSupport?.({ LitElement: w }), (0, Be.litElementPolyfillSupport)?.({ LitElement: w }), (Be.litElementVersions ??= []).push("4.2.2");
// node_modules/@lit/reactive-element/decorators/property.js
var Ve = {
	attribute: !0,
	type: String,
	converter: oe,
	reflect: !1,
	hasChanged: se
}, He = (e = Ve, t, n) => {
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
function T(e) {
	return (t, n) => typeof n == "object" ? He(e, t, n) : ((e, t, n) => {
		let r = t.hasOwnProperty(n);
		return t.constructor.createProperty(n, e), r ? Object.getOwnPropertyDescriptor(t, n) : void 0;
	})(e, t, n);
}
// node_modules/@lit/reactive-element/decorators/state.js
function E(e) {
	return T({
		...e,
		state: !0,
		attribute: !1
	});
}
// src/appliances.ts
function Ue(e) {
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
function We(e) {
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
function Ge(e, t) {
	if (!e) return null;
	let n = Date.parse(e);
	return Number.isNaN(n) || n <= t ? null : Math.ceil((n - t) / 6e4);
}
var Ke = /* @__PURE__ */ new Set([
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
function qe(e) {
	if (!e) return null;
	let t = e.split(":").map((e) => e.trim());
	for (let e of t.reverse()) if (Ke.has(e)) return e;
	return null;
}
// src/api.ts
function Je(e) {
	return e && typeof e == "object" && "code" in e ? String(e.code) : null;
}
function D(e) {
	return e && typeof e == "object" && "message" in e ? String(e.message) : String(e);
}
// src/charger-rules.ts
var Ye = [
	"plan",
	"now",
	"solar",
	"off"
];
function Xe(e) {
	switch (e.state) {
		case "charging":
		case "done": return e.mode === "solar" && e.state === "charging" ? "info" : "good";
		case "connected": return "info";
		case "blocked": return "bad";
		default: return "neutral";
	}
}
function Ze(e) {
	return e.mode === "solar" && (e.state === "charging" || e.state === "connected") ? "charger.state.solar" : `charger.state.${e.state}`;
}
var Qe = {
	grid_limit: "warn",
	no_headroom: "warn",
	other_captain: "warn",
	charger_smart_mode: "info",
	evcc_found: "info",
	plan_failed: "bad"
};
function $e(e) {
	let t = [], n = e.reason?.split(":")[0].trim();
	return n && n in Qe && t.push({
		key: `charger.reason.${n}`,
		tone: Qe[n]
	}), e.continuous && e.state !== "idle" && t.push({
		key: "charger.continuous",
		tone: "info"
	}), e.reachable === !1 && e.state !== "idle" && e.mode === "plan" && t.push({
		key: "charger.unreachable",
		tone: "bad"
	}), t;
}
function et(e) {
	if (e.charged_kwh === null || e.remaining_kwh === null) return null;
	let t = e.charged_kwh + e.remaining_kwh;
	return t <= 0 ? e.charged_kwh > 0 ? 100 : null : Math.round(100 * e.charged_kwh / t);
}
function tt(e, t) {
	return e == null ? null : `${new Intl.NumberFormat(t, {
		minimumFractionDigits: 1,
		maximumFractionDigits: 1
	}).format(e / 1e3)} kW`;
}
function O(e, t) {
	return e == null ? null : `${new Intl.NumberFormat(t, { maximumFractionDigits: 1 }).format(e)} kWh`;
}
function nt(e, t, n) {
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
function rt(e, t, n) {
	if (!n) return null;
	let r = Date.parse(e), i = Date.parse(t), a = Date.parse(n);
	return [
		r,
		i,
		a
	].some(Number.isNaN) || a < r || a > i ? null : (a - r) / (i - r);
}
function it(e) {
	if (!e) return null;
	let t = new Date(e);
	return Number.isNaN(t.getTime()) ? null : `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
}
// src/kinds.ts
var at = {
	washer: y`<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="13" r="5"/><circle cx="8" cy="5.5" r="0.6"/>`,
	dishwasher: y`<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8h16"/><path d="M8 13h8M8 16h8"/>`,
	dryer: y`<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="13" r="5"/><path d="M9.5 13a2.5 2.5 0 0 1 5 0"/>`,
	charger: y`<rect x="4" y="3" width="11" height="18" rx="2"/><path d="M7 7h5"/><path d="M10.5 10 8 14h3l-2 4"/><path d="M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-2-2"/>`,
	airco: y`<rect x="2.5" y="5" width="19" height="8" rx="2"/><path d="M5.5 10.5h13"/><path d="M8 16c0 1.5-1 2-1 3.5M12 16c0 1.5-1 2-1 3.5M16 16c0 1.5-1 2-1 3.5"/>`,
	heat_pump: y`<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="10" cy="12" r="4"/><path d="M10 8v8M6 12h8"/><path d="M17 9v6"/>`,
	boiler: y`<rect x="6" y="2.5" width="12" height="19" rx="5"/><path d="M12 8c-1.6 2-2.4 3.3-2.4 4.4a2.4 2.4 0 0 0 4.8 0C14.4 11.3 13.6 10 12 8z"/>`
};
function k(e, t = 40) {
	let n = e && e in at ? e : "washer", r = Math.round(t * .6);
	return v`<span
    style="flex:none;width:${t}px;height:${t}px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--z-k-${n});color:var(--z-k-${n}-fg)"
    ><svg width=${r} height=${r} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${at[n]}</svg></span
  >`;
}
// src/define.ts
function A(e) {
	return (t) => (customElements.get(e) || customElements.define(e, t), t);
}
// src/format.ts
function j(e, t, n = Date.now()) {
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
function M(e, t) {
	return new Intl.DateTimeFormat(t, {
		hour: "2-digit",
		minute: "2-digit"
	}).format(new Date(e));
}
function ot(e, t, n) {
	return new Intl.NumberFormat(t, {
		minimumFractionDigits: n,
		maximumFractionDigits: n
	}).format(e);
}
function N(e, t) {
	let n = new Intl.NumberFormat(t, {
		style: "currency",
		currency: "EUR",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	}).format(Math.abs(e));
	return e < 0 ? "−" + n : n;
}
// src/i18n.ts
var st = {
	nl: {
		title: "Zephyr Control",
		tabs: {
			appliances: "Apparaten",
			charger: "Laadpaal",
			settings: "Instellingen",
			overview: "Overzicht"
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
			plan: "Plannen",
			plan_at: "Plannen om {time}",
			earliest_hint: "Leeg: vanaf nu",
			done_by_hint: "Leeg: de eigen instelling van het apparaat"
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
		},
		overview: {
			next24: "Komende 24 uur",
			nothing_planned: "niets gepland",
			legend: {
				cheap: "goedkoop",
				dear: "duur",
				running: "draait",
				planned: "gepland",
				window: "mag draaien",
				solar: "laden op zon",
				ready_by: "klaar om",
				normal: "normaal"
			},
			appliances: "Apparaten",
			plan_tonight: "Alles voor vannacht plannen",
			now: "Nu",
			next: "Volgende",
			nothing: "Niets",
			nothing_runs: "er draait niets",
			running_left: "draait, nog {time}",
			ready_at: "klaar {time}",
			from: "vanaf {time}",
			saved_today: "Vandaag bespaard",
			today: "Vandaag",
			vs_now: "t.o.v. direct starten",
			started_at: "gestart {time}",
			left: "nog {time}",
			hm: "{h} u {m} min",
			m: "{m} min",
			saved: "Bespaard",
			soc_to: "accu {from}% → {to}%",
			still: "nog {energy}",
			to_charger: "Naar de laadpaal",
			price_range: "{lo} – {hi} per kWh",
			chart_label: "Stroomprijs per kwartier met de geplande apparaten"
		},
		log: {
			title: "Logboek",
			today_cost: "vandaag {amount}",
			today_saved: "bespaard {amount}",
			started: "{name} gestart",
			done: "{name} klaar",
			failed: "{name} mislukt",
			charged: "{name} klaar, {energy}",
			skipped: "{name} overgeslagen",
			by: {
				plan: "volgens plan",
				user: "door jou",
				other: "door een ander"
			}
		},
		climate: {
			section: "Klimaat",
			kind: {
				airco: "airco",
				heat_pump: "warmtepomp",
				boiler: "elektrische boiler"
			},
			hvac: {
				heat: "verwarmen",
				cool: "koelen",
				heat_cool: "verwarmen/koelen",
				auto: "automatisch",
				dry: "drogen",
				fan_only: "ventileren",
				heat_pump: "warmtepomp",
				eco: "eco",
				electric: "elektrisch",
				performance: "prestatie",
				high_demand: "veel vraag"
			},
			switch: "schakelaar",
			ready_by: "boost klaar om {time}",
			modes: "Boost",
			mode: {
				plan: "Volgens plan",
				solar: "Alleen zon",
				shadow: "Schaduw",
				off: "Uit"
			},
			chip: {
				boosting: "Boost",
				sg_3: "Aanbevolen aan",
				on: "Aan",
				blocked: "Wacht tot morgen",
				other_state: "Andere stand",
				other_captain: "Iemand anders stuurt",
				off: "Uit",
				device_off: "Staat uit",
				shadow: "Schaduw",
				planned: "Gepland",
				wait_sun: "Wacht op zon",
				idle: "Niets gepland"
			},
			note: {
				blocked: "Door jou aangepast. Control wacht tot morgen en zet niets terug.",
				other_state_sg: "Staat in een andere stand ({n}, {state}) — Control doet niets tot hij weer op normaal staat.",
				other_state_switch: "Al aangezet door een ander — Control doet niets.",
				other_captain: "Iemand anders stuurt dit apparaat. Kies een stand om het over te nemen.",
				device_off_airco: "De airco staat uit. Control boost alleen als hij aan staat op verwarmen of koelen, en zet hem nooit zelf aan.",
				device_off: "Staat uit. Control boost alleen als hij aan staat, en zet hem nooit zelf aan.",
				at_limit: "Al op de grens ({limit}): Control boost nu niet verder.",
				grid_limit: "Even niet: het net zit vol.",
				no_zephyr: "Geen verbinding met ZEPHYR: geen boost.",
				solar: "Alleen zon: Control boost zodra er zon over is."
			},
			sg: {
				1: "Geblokkeerd door de netbeheerder",
				2: "Normaal",
				3: "Aanbevolen aan (boost)",
				4: "Geforceerd aan"
			},
			switch_label: "Schakelaar",
			on: "Aan",
			off: "Uit",
			until_by_control: "tot {time}, door Control",
			now: "Nu",
			water_now: "Water nu",
			setpoint: "Ingesteld",
			target: "Doel",
			boost: "boost",
			boost_today: "Boost vandaag",
			next: "Volgende"
		}
	},
	en: {
		title: "Zephyr Control",
		tabs: {
			appliances: "Appliances",
			charger: "Charger",
			settings: "Settings",
			overview: "Overview"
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
			plan: "Plan",
			plan_at: "Plan for {time}",
			earliest_hint: "Empty: from now",
			done_by_hint: "Empty: the appliance's own setting"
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
		},
		overview: {
			next24: "Next 24 hours",
			nothing_planned: "nothing planned",
			legend: {
				cheap: "cheap",
				dear: "expensive",
				running: "running",
				planned: "planned",
				window: "may run",
				solar: "charging on solar",
				ready_by: "ready by",
				normal: "normal"
			},
			appliances: "Appliances",
			plan_tonight: "Plan everything for tonight",
			now: "Now",
			next: "Next",
			nothing: "Nothing",
			nothing_runs: "nothing is running",
			running_left: "running, {time} left",
			ready_at: "ready {time}",
			from: "from {time}",
			saved_today: "Saved today",
			today: "Today",
			vs_now: "vs. starting right away",
			started_at: "started {time}",
			left: "{time} left",
			hm: "{h} h {m} min",
			m: "{m} min",
			saved: "Saved",
			soc_to: "battery {from}% → {to}%",
			still: "{energy} to go",
			to_charger: "To the charger",
			price_range: "{lo} – {hi} per kWh",
			chart_label: "Electricity price per quarter with the planned appliances"
		},
		log: {
			title: "Log",
			today_cost: "today {amount}",
			today_saved: "saved {amount}",
			started: "{name} started",
			done: "{name} done",
			failed: "{name} failed",
			charged: "{name} done, {energy}",
			skipped: "{name} skipped",
			by: {
				plan: "by plan",
				user: "by you",
				other: "by someone else"
			}
		},
		climate: {
			section: "Climate",
			kind: {
				airco: "air conditioner",
				heat_pump: "heat pump",
				boiler: "electric water heater"
			},
			hvac: {
				heat: "heating",
				cool: "cooling",
				heat_cool: "heat/cool",
				auto: "auto",
				dry: "dry",
				fan_only: "fan only",
				heat_pump: "heat pump",
				eco: "eco",
				electric: "electric",
				performance: "performance",
				high_demand: "high demand"
			},
			switch: "switch",
			ready_by: "boost ready by {time}",
			modes: "Boost",
			mode: {
				plan: "By plan",
				solar: "Solar only",
				shadow: "Shadow",
				off: "Off"
			},
			chip: {
				boosting: "Boost",
				sg_3: "Recommended on",
				on: "On",
				blocked: "Waits until tomorrow",
				other_state: "Other state",
				other_captain: "Someone else controls it",
				off: "Off",
				device_off: "Switched off",
				shadow: "Shadow",
				planned: "Planned",
				wait_sun: "Waiting for sun",
				idle: "Nothing planned"
			},
			note: {
				blocked: "Changed by you. Control waits until tomorrow and sets nothing back.",
				other_state_sg: "In another state ({n}, {state}) — Control does nothing until it is back on normal.",
				other_state_switch: "Already switched on by someone else — Control does nothing.",
				other_captain: "Someone else controls this device. Choose a mode to take over.",
				device_off_airco: "The air conditioner is off. Control only boosts when it is on heating or cooling, and never switches it on itself.",
				device_off: "Switched off. Control only boosts when it is on, and never switches it on itself.",
				at_limit: "Already at the limit ({limit}): Control does not boost further now.",
				grid_limit: "Not now: the grid is full.",
				no_zephyr: "No connection with ZEPHYR: no boost.",
				solar: "Solar only: Control boosts as soon as there is solar to spare."
			},
			sg: {
				1: "Blocked by the grid operator",
				2: "Normal",
				3: "Recommended on (boost)",
				4: "Forced on"
			},
			switch_label: "Switch",
			on: "On",
			off: "Off",
			until_by_control: "until {time}, by Control",
			now: "Now",
			water_now: "Water now",
			setpoint: "Set to",
			target: "Target",
			boost: "boost",
			boost_today: "Boost today",
			next: "Next"
		}
	}
};
function ct(e) {
	return e?.toLowerCase().startsWith("nl") ? "nl" : "en";
}
function P(e, t, n = {}) {
	let r = (e) => {
		let n = e;
		for (let e of t.split(".")) {
			if (typeof n != "object" || !n) return;
			n = n[e];
		}
		return typeof n == "string" ? n : void 0;
	};
	return (r(st[e]) ?? r(st.en) ?? t).replace(/\{(\w+)\}/g, (e, t) => t in n ? String(n[t]) : e);
}
// src/theme.ts
var F = o`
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
    --z-sun-line: #9a5a00;
    --z-price: rgba(31, 95, 196, 0.3);
    --z-k-washer: #dbe8fb;
    --z-k-washer-fg: #1f5fc4;
    --z-k-dishwasher: #ddf2ec;
    --z-k-dishwasher-fg: #0b7a64;
    --z-k-dryer: #fdebd5;
    --z-k-dryer-fg: #9a5a00;
    --z-k-charger: #ece6fb;
    --z-k-charger-fg: #5b3fc4;
    --z-k-airco: #e3f1f7;
    --z-k-airco-fg: #0b6e8a;
    --z-k-heat_pump: #e3f1f7;
    --z-k-heat_pump-fg: #0b6e8a;
    --z-k-boiler: #e3f1f7;
    --z-k-boiler-fg: #0b6e8a;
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
    --z-sun-line: #f0c48a;
    --z-price: rgba(140, 170, 220, 0.32);
    --z-k-washer: #1b2433;
    --z-k-washer-fg: #8fb3e8;
    --z-k-dishwasher: #163b33;
    --z-k-dishwasher-fg: #7fd3bd;
    --z-k-dryer: #3a2a14;
    --z-k-dryer-fg: #f0c48a;
    --z-k-charger: #2a2440;
    --z-k-charger-fg: #b7a6f0;
    --z-k-airco: #13303a;
    --z-k-airco-fg: #8fd0e6;
    --z-k-heat_pump: #13303a;
    --z-k-heat_pump-fg: #8fd0e6;
    --z-k-boiler: #13303a;
    --z-k-boiler-fg: #8fd0e6;
    --z-good-bg: #163b33;
    --z-good-text: #9fe3cf;
    --z-bad-bg: #3d1a1a;
    --z-bad-text: #f5b4b4;
  }
`;
// \0@oxc-project+runtime@0.161.0/helpers/esm/decorate.js
function I(e, t, n, r) {
	var i = arguments.length, a = i < 3 ? t : r === null ? r = Object.getOwnPropertyDescriptor(t, n) : r, o;
	if (typeof Reflect == "object" && typeof Reflect.decorate == "function") a = Reflect.decorate(e, t, n, r);
	else for (var s = e.length - 1; s >= 0; s--) (o = e[s]) && (a = (i < 3 ? o(a) : i > 3 ? o(t, n, a) : o(t, n)) || a);
	return i > 3 && a && Object.defineProperty(t, n, a), a;
}
// src/log.ts
var L = class extends w {
	constructor(...e) {
		super(...e), this.language = "en", this.data = null, this.dark = !1;
	}
	get locale() {
		return this.hass?.locale?.language ?? this.hass?.language ?? this.language;
	}
	who(e) {
		let t = this.data?.appliances.find((t) => t.id === e);
		if (t) return {
			name: t.name,
			kind: t.kind ?? "washer"
		};
		let n = this.data?.chargers?.find((t) => t.id === e);
		return n ? {
			name: n.name,
			kind: "charger"
		} : {
			name: "—",
			kind: "washer"
		};
	}
	text(e, t) {
		let n = this.language, r = `log.${e.event}`, i = P(n, r, {
			name: t,
			energy: O(e.energy_kwh, this.locale) ?? ""
		});
		if (i === r && (i = `${t}: ${e.event}`), e.event === "started" && e.by) {
			let t = P(n, `log.by.${e.by}`);
			t !== `log.by.${e.by}` && (i += `, ${t}`);
		}
		return i;
	}
	render() {
		let e = this.data?.log ?? [];
		if (!e.length) return v``;
		let t = this.language, n = this.data?.today, r = [];
		return n?.cost_eur != null && r.push(P(t, "log.today_cost", { amount: N(n.cost_eur, this.locale) })), n?.saved_eur != null && r.push(P(t, "log.today_saved", { amount: N(n.saved_eur, this.locale) })), v`<section class="card">
      <div class="head">
        <h2>${P(t, "log.title")}</h2>
        ${r.length ? v`<span class="muted small">${r.join(" · ")}</span>` : x}
      </div>
      ${e.map((e) => {
			let t = this.who(e.id);
			return v`<div class="row">
          <span class="time muted">${M(Date.parse(e.at), this.locale)}</span>
          ${k(t.kind, 24)}
          <span class="what ${e.event === "failed" ? "bad" : ""}">${this.text(e, t.name)}</span>
          <span class="cost muted">${e.cost_eur == null ? "—" : N(e.cost_eur, this.locale)}</span>
        </div>`;
		})}
    </section>`;
	}
	static {
		this.styles = [F, o`
      :host {
        display: block;
      }
      .card {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 16px 18px;
        display: grid;
        gap: 4px;
      }
      .head {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 4px 12px;
        padding-bottom: 6px;
      }
      h2 {
        margin: 0;
        flex: 1;
        font-size: 17px;
        font-weight: 600;
      }
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
      }
      .row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 0;
        border-top: 1px solid var(--z-border);
        font-size: 14px;
      }
      .time {
        width: 44px;
        flex: none;
        font-size: 13px;
        font-variant-numeric: tabular-nums;
      }
      .what {
        flex: 1;
        min-width: 0;
      }
      .what.bad {
        color: var(--z-bad-text);
      }
      .cost {
        white-space: nowrap;
      }
    `];
	}
};
I([T({ attribute: !1 })], L.prototype, "hass", void 0), I([T({ attribute: !1 })], L.prototype, "language", void 0), I([T({ attribute: !1 })], L.prototype, "data", void 0), I([T({
	type: Boolean,
	reflect: !0
})], L.prototype, "dark", void 0), L = I([A("zephyr-control-log")], L);
// src/overview-rules.ts
var lt = 9e5;
function R(e, t) {
	let n = Date.parse(e), r = Date.parse(t);
	return Number.isNaN(n) || Number.isNaN(r) || r <= n ? null : (e) => {
		if (!e) return null;
		let t = Date.parse(e);
		return Number.isNaN(t) ? null : Math.min(1, Math.max(0, (t - n) / (r - n)));
	};
}
function ut(e, t, n, r) {
	let i = e(t), a = e(n);
	return i === null || a === null || a <= i ? null : {
		from: i,
		to: a,
		kind: r
	};
}
function dt(e, t) {
	let n = R(e.now, e.horizon_end);
	if (!n) return [];
	if (t.state === "running" || t.state === "starting") {
		let r = ut(n, t.started_at ?? e.now, t.planned_finish, "running");
		return r ? [r] : [];
	}
	if (![
		"planned",
		"waiting",
		"shadow"
	].includes(t.state)) return [];
	let r = ut(n, t.planned_start, t.planned_finish, "planned");
	if (r) return [r];
	let i = ut(n, t.window_start, t.window_end, "window");
	return i ? [i] : [];
}
function ft(e, t) {
	let n = R(e.now, e.horizon_end);
	if (!n) return [];
	let r = [];
	for (let e of t.blocks) {
		let i = ut(n, e.start, e.end, t.mode === "solar" ? "solar" : "planned");
		i && r.push(i.from === 0 && t.state === "charging" ? {
			...i,
			kind: t.mode === "solar" ? "solar" : "running"
		} : i);
	}
	return r;
}
function pt(e, t) {
	let n = R(e.now, e.horizon_end);
	if (!n || t.mode === "off") return [];
	let r = [];
	for (let e of t.blocks) {
		let i = ut(n, e.start, e.end, "planned");
		i && r.push(i.from === 0 && t.state === "boosting" ? {
			...i,
			kind: "running"
		} : i);
	}
	return r.sort((e, t) => e.from - t.from);
}
function mt(e, t) {
	if (!t) return null;
	let n = R(e.now, e.horizon_end);
	if (!n) return null;
	let r = t, i = /^(\d{1,2}):(\d{2})$/.exec(t);
	if (i) {
		let t = new Date(Date.parse(e.now));
		t.setHours(Number(i[1]), Number(i[2]), 0, 0), t.getTime() < Date.parse(e.now) && t.setDate(t.getDate() + 1), r = t.toISOString();
	}
	let a = n(r);
	return a === null || a <= 0 || a >= 1 ? null : a;
}
function ht(e, t) {
	if (e.state !== "running") return null;
	let n = e.started_at ? Date.parse(e.started_at) : NaN, r = e.planned_finish ? Date.parse(e.planned_finish) : NaN;
	return Number.isNaN(n) || Number.isNaN(r) || r <= n ? null : Math.round(Math.min(100, Math.max(0, 100 * (t - n) / (r - n))));
}
function gt(e, t) {
	if (!e) return null;
	let n = Date.parse(e);
	return Number.isNaN(n) || n <= t ? null : Math.ceil((n - t) / 6e4);
}
function _t(e) {
	if (e.cost_eur === null || e.cost_now_eur === null) return null;
	let t = e.cost_now_eur - e.cost_eur;
	return t > .005 ? t : null;
}
function vt(e) {
	return (e.state === "idle" || e.state === "done") && !e.reason;
}
function yt(e) {
	return e.appliances.filter((e) => e.mode === "control" && [
		"idle",
		"done",
		"failed"
	].includes(e.state));
}
function bt(e) {
	return {
		now: e.appliances.find((e) => e.state === "running" || e.state === "starting") ?? null,
		next: e.appliances.filter((e) => ["planned", "waiting"].includes(e.state) && (e.planned_start || e.window_start)).sort((e, t) => Date.parse(e.planned_start ?? e.window_start) - Date.parse(t.planned_start ?? t.window_start))[0] ?? null
	};
}
var xt = ["#65A982", "#238B57"], St = ["#D77979", "#C74747"], Ct = "#858B89", wt = .1;
function Tt(e, t) {
	try {
		return new Intl.DateTimeFormat("en-CA", {
			timeZone: t,
			year: "numeric",
			month: "2-digit",
			day: "2-digit"
		}).format(new Date(e));
	} catch {
		return e.slice(0, 10);
	}
}
function Et(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let r of e) {
		if (r.price === null || r.price === void 0) continue;
		let e = Tt(r.start, t), i = n.get(e);
		i ? i.push(r.price) : n.set(e, [r.price]);
	}
	let r = new Map([...n].map(([e, t]) => [e, {
		mean: t.reduce((e, t) => e + t, 0) / t.length,
		lo: Math.min(...t),
		hi: Math.max(...t)
	}]));
	return e.map((e) => {
		if (e.price === null || e.price === void 0) return null;
		let n = r.get(Tt(e.start, t));
		if (!n || n.mean <= 0) return Ct;
		let i = Math.abs(n.mean) * wt, a = n.mean - i, o = n.mean + i;
		return e.price <= a ? xt[(n.lo < a ? (a - e.price) / (a - n.lo) : 1) < .5 ? 0 : 1] : e.price >= o ? St[(n.hi > o ? (e.price - o) / (n.hi - o) : 1) < .5 ? 0 : 1] : Ct;
	});
}
function Dt(e, t) {
	let n = (e.timeline ?? []).filter((e) => !Number.isNaN(Date.parse(e.start))), r = R(e.now, e.horizon_end);
	if (!r || !n.some((e) => e.price !== null && e.price !== void 0)) return null;
	let i = n.map((e) => e.price).filter((e) => e != null), a = Math.min(0, ...i), o = Math.max(.01, ...i) - a, s = Et(n, t), c = [];
	return n.forEach((e, t) => {
		let n = Date.parse(e.start), i = r(e.start), a = r(new Date(n + lt).toISOString());
		i === null || a === null || a <= i || c.push({
			from: i,
			width: a - i,
			value: e.price === null || e.price === void 0 ? 0 : e.price / o,
			colour: s[t],
			start: e.start,
			price: e.price ?? null
		});
	}), c.length ? {
		bars: c,
		zero: -a / o
	} : null;
}
function Ot(e) {
	if (!R(e.now, e.horizon_end)) return [];
	let t = Date.parse(e.now), n = Date.parse(e.horizon_end), r = (e) => (/* @__PURE__ */ new Date(Math.round((t + e * (n - t)) / 6e4) * 6e4)).toISOString(), i = (e, t, n, i) => i.length ? {
		id: e,
		name: t,
		kind: n,
		spans: i,
		times: i.map((e) => ({
			start: r(e.from),
			end: r(e.to)
		})),
		alignEnd: i[0].from > .7
	} : null, a = [];
	for (let t of e.appliances) {
		let n = i(t.id, t.name, t.kind ?? "washer", dt(e, t));
		n && a.push(n);
	}
	for (let t of e.chargers ?? []) {
		let n = i(t.id, t.name, "charger", ft(e, t));
		n && a.push(n);
	}
	for (let t of e.climates ?? []) {
		let n = i(t.id, t.name, t.kind, pt(e, t));
		n && a.push(n);
	}
	return a.sort((e, t) => e.spans[0].from - t.spans[0].from);
}
// src/timeline.ts
var kt = "plan-appliance", z = class extends w {
	constructor(...e) {
		super(...e), this.language = "en", this.data = null, this.dark = !1;
	}
	get locale() {
		return this.hass?.locale?.language ?? this.hass?.language ?? this.language;
	}
	rows(e) {
		let t = e.appliances.map((t) => ({
			id: t.id,
			name: t.name,
			kind: t.kind ?? "washer",
			spans: dt(e, t),
			goal: ["planned", "waiting"].includes(t.state) ? mt(e, t.done_by) : null,
			charger: !1
		}));
		for (let n of e.chargers ?? []) t.push({
			id: n.id,
			name: n.name,
			kind: "charger",
			spans: ft(e, n),
			goal: n.state === "idle" ? null : mt(e, n.ready_by),
			charger: !0
		});
		return t;
	}
	render() {
		let e = this.data;
		if (!e) return v``;
		let t = this.rows(e);
		if (!t.length) return v``;
		let n = Dt(e, this.hass?.config?.time_zone);
		return n ? this.chart(e, n, t) : this.plain(e, t);
	}
	chart(e, t, n) {
		let r = this.language, i = this.locale, a = Ot(e), o = t.bars.filter((e) => e.price !== null), s = o[0]?.price ?? null, c = Math.min(...o.map((e) => e.price)), l = Math.max(...o.map((e) => e.price)), u = [...new Set(n.map((e) => e.goal).filter((e) => e !== null).map((e) => e.toFixed(4)))].map(Number), d = 1e3, f = 100 * (1 - t.zero);
		return v`<section class="card">
      <div class="title">
        <h2>${P(r, "overview.next24")}</h2>
        ${s === null ? x : v`<span class="muted small"
              >${P(r, "label.now")} <b class="now-price">${N(s, i)}</b> ·
              ${P(r, "overview.price_range", {
			lo: N(c, i),
			hi: N(l, i)
		})}</span
            >`}
      </div>
      ${a.length ? v`<div class="lanes">
            ${a.map((e) => v`<div class="lane">
                <span class="lane-label ${e.alignEnd ? "end" : ""}" style=${e.alignEnd ? `right:${(1 - e.spans[e.spans.length - 1].to) * 100}%` : `left:${e.spans[0].from * 100}%`}
                  >${k(e.kind, 20)}<b>${e.name}</b
                  ><span class="lane-times muted"
                    >${e.times.map((e) => `${M(Date.parse(e.start), i)} – ${M(Date.parse(e.end), i)}`).join(", ")}</span
                  ></span
                >
                ${e.spans.map((t) => v`<span class="lane-line" style="left:${t.from * 100}%;width:${(t.to - t.from) * 100}%;background:var(--z-k-${e.kind}-fg)"></span>`)}
              </div>`)}
          </div>` : x}
      <svg class="chart" viewBox="0 0 ${d} ${100}" preserveAspectRatio="none" role="img" aria-label=${P(r, "overview.chart_label")}>
        ${a.flatMap((e) => e.spans.map((t) => y`<rect class="col" x=${t.from * d} y="0" width=${(t.to - t.from) * d} height=${100} style="fill:var(--z-k-${e.kind}-fg)" />`))}
        ${t.bars.map((e) => {
			let t = Math.abs(e.value) * 100, n = e.value >= 0 ? f - t : f;
			return y`<rect x=${e.from * d + .6} y=${n} width=${Math.max(.8, e.width * d - 1.2)} height=${t} style="fill:${e.colour ?? "transparent"}"><title>${M(Date.parse(e.start), i)} · ${e.price === null ? "—" : N(e.price, i)}</title></rect>`;
		})}
        ${t.zero > .001 ? y`<rect x="0" y=${f - .3} width=${d} height="0.6" class="zero" />` : x}
        <rect x="0" y="0" width="3" height=${100} class="nowline" />
        ${u.map((e) => y`<rect x=${e * d - 1} y="0" width="3" height=${100} class="goalline" />`)}
      </svg>
      <div class="line">
        <div class="ticks">${this.ticks(e)}</div>
      </div>
      <div class="legend muted">
        <span><i class="sw" style="background:${xt[1]}"></i>${P(r, "overview.legend.cheap")}</span>
        <span><i class="sw" style="background:${Ct}"></i>${P(r, "overview.legend.normal")}</span>
        <span><i class="sw" style="background:${St[1]}"></i>${P(r, "overview.legend.dear")}</span>
        ${u.length ? v`<span><i class="goal-sw"></i>${P(r, "overview.legend.ready_by")}</span>` : x}
      </div>
    </section>`;
	}
	plain(e, t) {
		let n = this.language, r = t.every((e) => !e.spans.length), i = new Set(t.flatMap((e) => e.spans.map((e) => e.kind))), a = t.some((e) => e.goal !== null);
		return v`<section class="card">
      <div class="title"><h2>${P(n, "overview.next24")}</h2></div>
      ${t.map((e) => this.row(e, r))}
      <div class="line">
        <span class="label"></span>
        <div class="ticks">${this.ticks(e)}</div>
      </div>
      <div class="legend muted">
        ${i.has("running") ? v`<span><i class="sw running"></i>${P(n, "overview.legend.running")}</span>` : x}
        ${i.has("planned") ? v`<span><i class="sw planned"></i>${P(n, "overview.legend.planned")}</span>` : x}
        ${i.has("window") ? v`<span><i class="sw window"></i>${P(n, "overview.legend.window")}</span>` : x}
        ${i.has("solar") ? v`<span><i class="sw solar"></i>${P(n, "overview.legend.solar")}</span>` : x}
        ${a ? v`<span><i class="goal-sw"></i>${P(n, "overview.legend.ready_by")}</span>` : x}
      </div>
    </section>`;
	}
	row(e, t) {
		let n = this.language;
		return v`<div class="line">
      <span class="label">${k(e.kind, 24)}<span class="name">${e.name}</span></span>
      <div class="track">
        ${e.spans.map((e) => v`<div class="span ${e.kind}" style="left:${e.from * 100}%;width:${Math.max(.8, (e.to - e.from) * 100)}%"></div>`)}
        ${e.goal === null ? x : v`<div class="goal" style="left:${e.goal * 100}%"></div>`}
        ${t && !e.charger ? v`<span class="none muted">${P(n, "overview.nothing_planned")}</span>
              ${v`<button
                    class="plan"
                    @click=${() => this.dispatchEvent(new CustomEvent(kt, {
			detail: { id: e.id },
			bubbles: !0,
			composed: !0
		}))}
                  >
                    ${P(n, "button.plan")}
                  </button>`}` : x}
      </div>
    </div>`;
	}
	ticks(e) {
		let t = Date.parse(e.now), n = Date.parse(e.horizon_end), r = [v`<span style="left:0">${P(this.language, "label.now")}</span>`];
		if (Number.isNaN(t) || Number.isNaN(n) || n <= t) return r;
		let i = new Date(t);
		i.setMinutes(0, 0, 0), i.setHours(Math.ceil((i.getHours() + 1) / 6) * 6);
		for (let e = i.getTime(); e < n; e += 216e5) {
			let i = (e - t) / (n - t);
			i > .08 && i < .92 && r.push(v`<span class="mid" style="left:${i * 100}%">${M(e, this.locale)}</span>`);
		}
		return r;
	}
	static {
		this.styles = [F, o`
      :host {
        display: block;
      }
      .card {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 16px 18px;
        display: grid;
        gap: 10px;
      }
      .title {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 4px 12px;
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
      .line {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .label {
        width: 130px;
        flex: none;
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 14px;
        min-width: 0;
      }
      .name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .track {
        position: relative;
        flex: 1;
        height: 32px;
        border-radius: 8px;
        background: var(--z-bg);
        display: flex;
        align-items: center;
        padding: 0 4px 0 10px;
        box-sizing: border-box;
        min-width: 0;
      }
      .span {
        position: absolute;
        top: 7px;
        bottom: 7px;
        border-radius: 6px;
        background: var(--z-accent);
      }
      .span.running {
        background: var(--z-ok);
      }
      .span.window {
        background: color-mix(in srgb, var(--z-accent) 35%, transparent);
      }
      .span.solar {
        background: var(--z-solar);
      }
      .goal {
        position: absolute;
        top: 3px;
        bottom: 3px;
        width: 2px;
        background: var(--z-goal);
      }
      .none {
        flex: 1;
        font-size: 13px;
      }
      .plan {
        position: relative;
        min-height: 26px;
        padding: 0 12px;
        border-radius: 8px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        font-size: 13px;
        cursor: pointer;
      }
      .ticks {
        position: relative;
        flex: 1;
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
        gap: 6px 16px;
        font-size: 12px;
      }
      .legend span {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .sw {
        width: 14px;
        height: 10px;
        border-radius: 3px;
      }
      .sw.solar {
        background: var(--z-solar);
      }
      .now-price {
        color: var(--z-text);
        font-size: 15px;
      }
      .lanes {
        display: grid;
        gap: 2px;
      }
      .lane {
        position: relative;
        height: 30px;
      }
      .lane-label {
        position: absolute;
        top: 0;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        white-space: nowrap;
      }
      .lane-label b {
        font-weight: 600;
      }
      .lane-line {
        position: absolute;
        bottom: 2px;
        height: 3px;
        border-radius: 2px;
      }
      .chart {
        display: block;
        width: 100%;
        height: 180px;
      }
      .chart .col {
        fill-opacity: 0.16;
      }
      :host([dark]) .chart .col {
        fill-opacity: 0.24;
      }
      .chart .nowline {
        fill: var(--z-text);
      }
      .chart .goalline {
        fill: var(--z-goal);
      }
      .chart .zero {
        fill: var(--z-muted);
      }
      .sw.running {
        background: var(--z-ok);
      }
      .sw.planned {
        background: var(--z-accent);
      }
      .sw.window {
        background: color-mix(in srgb, var(--z-accent) 35%, transparent);
      }
      .goal-sw {
        width: 2px;
        height: 12px;
        background: var(--z-goal);
      }
      @media (max-width: 600px) {
        .card {
          padding: 14px;
        }
        .line {
          flex-wrap: wrap;
          gap: 4px;
        }
        .label {
          width: 100%;
          font-size: 13px;
        }
        .line > .label:empty {
          display: none;
        }
        .track,
        .ticks {
          flex-basis: 100%;
        }
        .lane-times {
          display: none;
        }
        .chart {
          height: 140px;
        }
      `];
	}
};
I([T({ attribute: !1 })], z.prototype, "hass", void 0), I([T({ attribute: !1 })], z.prototype, "language", void 0), I([T({ attribute: !1 })], z.prototype, "data", void 0), I([T({
	type: Boolean,
	reflect: !0
})], z.prototype, "dark", void 0), z = I([A("zephyr-control-timeline")], z);
// src/zephyr/format.ts
var At = "−", jt = /* @__PURE__ */ new Map(), Mt = /* @__PURE__ */ new Map();
function Nt(e, t) {
	let n = `${e}|${JSON.stringify(t)}`, r = jt.get(n);
	return r || (r = new Intl.DateTimeFormat(e, t), jt.set(n, r)), r;
}
function Pt(e, t) {
	let n = `${e}|${JSON.stringify(t)}`, r = Mt.get(n);
	return r || (r = new Intl.NumberFormat(e, t), Mt.set(n, r)), r;
}
function Ft(e, t, n) {
	return Pt(t, {
		minimumFractionDigits: n,
		maximumFractionDigits: n
	}).format(e);
}
function B(e, t) {
	let n = Pt(t, {
		style: "currency",
		currency: "EUR",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	}).format(Math.abs(e));
	return e < 0 ? At + n : n;
}
function V(e, t, n = 1) {
	return `${Ft(e, t, n)} kWh`;
}
function It(e, t) {
	return `${Ft(Math.round(e), t, 0)} %`;
}
function H(e, t, n) {
	return Nt(t, {
		hour: "2-digit",
		minute: "2-digit",
		hour12: !1,
		timeZone: n
	}).format(new Date(e));
}
function Lt(e, t, n) {
	return Nt(t, {
		weekday: "short",
		day: "numeric",
		month: "short",
		timeZone: n
	}).format(new Date(e));
}
// src/zephyr/i18n.ts
var Rt = {
	nl: {
		plan: {
			title: "Prijzen en plan",
			title_today: "vandaag",
			title_tomorrow: "morgen",
			title_both: "vandaag en morgen",
			period: "Periode",
			today: "Vandaag",
			tomorrow: "Morgen",
			both: "48 uur",
			now: "Nu · {time}",
			per_kwh: "per kWh, all-in",
			unknown: "nog niet bekend",
			expected_at: "meestal rond 13:00",
			known_at: "bekend sinds {time}",
			sun_day: "zon verwacht {kwh}",
			sun_today: "zon vandaag {kwh}",
			sun_rest: "nog {kwh}",
			stats: "gem. {avg} · laagst {low} · hoogst {high}",
			no_prices: "Geen prijzen voor nu. ZEPHYR houdt het net op nul tot er weer prijzen zijn.",
			reserve: "Bewaarde prijzen: de prijsbron heeft nog geen prijs voor nu.",
			indicative: "De prijzen van morgen zijn nog niet bekend. Het plan voor morgen is indicatief (patroon van vandaag, gestreept).",
			indicative_forecast: "De prijzen van morgen zijn nog niet bekend. Het plan voor morgen rekent met de verwachting van {name} (gestreept).",
			no_quarters: "Geen prijzen voor deze periode.",
			now_short: "nu",
			indicative_short: "indicatief",
			tip_buy: "Inkoop {price}",
			tip_sell: "Teruglevering {price}",
			tip_soc: "SOC na dit kwartier {soc}",
			tip_energy: "Zon {solar} · huis {load}",
			aria: "Prijzen per kwartier; laagst {low} om {low_time}, hoogst {high} om {high_time}. Pijltjestoetsen tonen een kwartier.",
			legend_price: "Prijs per kwartier",
			legend_soc: "SOC verwacht",
			legend_past: "Lichter = voorbij (wat er echt gebeurde)",
			mode_note: "Zo zou het plan zijn. ZEPHYR volgt nu de modus {mode}.",
			shadow_note: "ZEPHYR rekent dit plan mee, maar stuurt de accu niet (schaduwmodus).",
			tip_empty: "Accu leeg: leveren zodra er weer lading is",
			legend_empty: "Accu leeg (niets meer boven minimum en buffer)",
			legend_soc_past: "SOC gemeten",
			actual: "werkelijk",
			no_record: "Niet vastgelegd (HA stond uit)",
			tip_soc_past: "SOC na dit kwartier {soc} (gemeten)",
			tip_energy_past: "Zon {solar} · huis {load}",
			legend_solar: "Zon",
			tip_airco: "Niet uit de accu {kwh}",
			legend_solar_over: "Zon over (accu kan laden)",
			spread: "prijsverschil {value}",
			spread_title: "Hoeveel duurder het duurste kwartier is dan het gemiddelde van de dag. Ruwe maat voor wat leveren op de duurste momenten oplevert, vóór verlies (± 14 %) en slijtage. Bij een gemiddelde rond nul of negatief: het verschil in euro.",
			tip_appliances: "Apparaten: {kwh}",
			runs_label: "Geplande apparaten",
			curtail_mark: "Zonne-overschot wordt afgeknepen",
			tip_curtail: "Terugleverprijs {price}: zonne-overschot {kwh} wordt afgeknepen",
			tip_export_cost: "Teruglevering kost {euro} (geen afknijpen ingesteld)",
			neg_today: "Vandaag {hours} uur negatieve terugleverprijs. Afknijpen staat uit; dat kost naar verwachting {euro}.",
			neg_tomorrow: "Morgen {hours} uur negatieve terugleverprijs. Afknijpen staat uit; dat kost naar verwachting {euro}.",
			neg_both: "Vandaag en morgen {hours} uur negatieve terugleverprijs. Afknijpen staat uit; dat kost naar verwachting {euro}.",
			neg_link: "Instelling aanpassen →",
			legend_negative: "Negatieve terugleverprijs",
			fc_would: "zou nu {action}",
			fc_used: "plan rekent mee",
			fc_source: "bron: {name}",
			fc_action_L: "laden",
			fc_action_H: "vasthouden",
			fc_action_H0: "vasthouden, zon naar het net",
			fc_action_N: "leveren",
			fc_action_X: "terugleveren",
			fc_label: "Verwacht",
			fc_stats: "gem. {avg} · laagst {lowat} · hoogst {at}",
			fc_info: "alleen ter info",
			legend_price_bands: "Prijs: goedkoop · normaal · duur",
			fc_info_label: "Wat de verwachting in de grafiek betekent",
			fc_info_bar_low: "Staaf: de prijs waarmee de planner rekent, de lage kant van de verwachting.",
			fc_info_bar_mid: "Staaf: de prijs waarmee de planner rekent, de middelste verwachting.",
			fc_info_line: "Stippellijn: de middelste verwachting.",
			fc_info_band: "Vlak: de band van laag tot hoog. Ongeveer 8 van de 10 prijzen vallen erbinnen.",
			fc_info_careful: "De planner rekent voorzichtig met de lage kant van de verwachting.",
			fc_old: "Verwachting van {when}: {h} uur oud bij het eerste verwachte kwartier.",
			fc_anchor: "Bijgesteld met {d} op de laatste echte prijzen, aflopend over 24 uur.",
			force: "Laden forceren",
			force_title: "Accu vol laden?",
			force_more: "Laadt de accu vol op de goedkoopste kwartieren van de bekende prijzen, ook als het niet loont. Gaat vanzelf uit als de accu vol is.",
			force_on: "Laden geforceerd sinds {time} – tot vol.",
			force_stop: "Stoppen",
			force_link: "Toch vol laden",
			force_now: "Laden geforceerd – laadt nu tot vol.",
			force_at: "Laden geforceerd – laadt vanaf {time} tot vol.",
			force_at_tomorrow: "Laden geforceerd – laadt morgen vanaf {time} tot vol.",
			force_full: "Laden geforceerd – de accu is al vol.",
			force_none: "Laden geforceerd, maar het plan heeft geen laadkwartier binnen de bekende prijzen.",
			force_since: "Aan sinds {time}"
		},
		action: {
			standby: "Stand-by",
			charge: "Laden",
			deliver: "Leveren",
			hold: "Vasthouden",
			hold_export: "Vasthouden, zon naar het net",
			export: "Terugleveren",
			blocked: "Geblokkeerd",
			calibration: "Kalibratie"
		},
		card: {
			now: "Nu",
			tomorrow_at: "na 13:00",
			not_loaded: "ZEPHYR is niet geladen.",
			sets_title: "Accu",
			sets_sub: "{sets} sets · {packs} accu's · {kwh} kWh",
			delivering: "leveren",
			charging: "laden",
			idle: "stil",
			cycles: "Cycli",
			cycles_n: "{n} cycli",
			offline: "Offline",
			pack: "Accu {n}",
			name_prices: "ZEPHYR prijzen en plan",
			desc_prices: "Prijzen, plan en accu-lading, zoals in het ZEPHYR-paneel.",
			name_sets: "ZEPHYR sets",
			desc_sets: "Vermogen, lading per accu en cycli per set.",
			opt: {
				title: "Titel (leeg = standaard)",
				period: "Periode",
				lane: "Strook met acties",
				height: "Hoogte van de grafiek",
				packs: "Accu's per set",
				buttons: "Knoppen vandaag/morgen/48 uur"
			},
			prices_short: "Prijzen",
			now_short: "nu",
			today_short: "vandaag",
			tomorrow_short: "morgen",
			sets_sub_1: "1 set · {packs} accu's · {kwh} kWh",
			state_del: "Leveren",
			state_chg: "Laden",
			state_idle: "Stil"
		}
	},
	en: {
		plan: {
			title: "Prices and plan",
			title_today: "today",
			title_tomorrow: "tomorrow",
			title_both: "today and tomorrow",
			period: "Period",
			today: "Today",
			tomorrow: "Tomorrow",
			both: "48 hours",
			now: "Now · {time}",
			per_kwh: "per kWh, all-in",
			unknown: "not known yet",
			expected_at: "usually around 13:00",
			known_at: "known since {time}",
			sun_day: "sun expected {kwh}",
			sun_today: "sun today {kwh}",
			sun_rest: "{kwh} still to come",
			stats: "avg {avg} · lowest {low} · highest {high}",
			no_prices: "No prices for now. ZEPHYR keeps the grid at zero until prices are back.",
			reserve: "Saved prices: the price source has no price for now yet.",
			indicative: "Tomorrow's prices are not known yet. The plan for tomorrow is indicative (today's pattern, striped).",
			indicative_forecast: "Tomorrow's prices are not known yet. The plan for tomorrow uses the {name} forecast (striped).",
			no_quarters: "No prices for this period.",
			now_short: "now",
			indicative_short: "indicative",
			tip_buy: "Buy {price}",
			tip_sell: "Export {price}",
			tip_soc: "SOC after this quarter {soc}",
			tip_energy: "Solar {solar} · house {load}",
			aria: "Prices per quarter; lowest {low} at {low_time}, highest {high} at {high_time}. Arrow keys show a quarter.",
			legend_price: "Price per quarter",
			legend_soc: "SOC expected",
			legend_past: "Lighter = past (what actually happened)",
			mode_note: "This is what the plan would be. ZEPHYR now follows the mode {mode}.",
			shadow_note: "ZEPHYR calculates this plan but does not control the battery (shadow mode).",
			tip_empty: "Battery empty: delivers as soon as there is charge again",
			legend_empty: "Battery empty (nothing left above minimum and buffer)",
			legend_soc_past: "SOC measured",
			actual: "actual",
			no_record: "Not recorded (HA was off)",
			tip_soc_past: "SOC after this quarter {soc} (measured)",
			tip_energy_past: "Solar {solar} · house {load}",
			legend_solar: "Solar",
			tip_airco: "Not from the battery {kwh}",
			legend_solar_over: "Solar to spare (battery can charge)",
			spread: "spread {value}",
			spread_title: "How much more the most expensive quarter costs than the day's mean. A rough measure of what delivering at the most expensive moments earns, before losses (about 14 %) and wear. With a mean around zero or negative: the difference in euro.",
			tip_appliances: "Appliances: {kwh}",
			runs_label: "Planned appliances",
			curtail_mark: "Solar surplus is curtailed",
			tip_curtail: "Export price {price}: solar surplus {kwh} is curtailed",
			tip_export_cost: "Exporting costs {euro} (no curtailing set up)",
			neg_today: "Today {hours} h of negative export price. Curtailing is off; that is expected to cost {euro}.",
			neg_tomorrow: "Tomorrow {hours} h of negative export price. Curtailing is off; that is expected to cost {euro}.",
			neg_both: "Today and tomorrow {hours} h of negative export price. Curtailing is off; that is expected to cost {euro}.",
			neg_link: "Change the setting →",
			legend_negative: "Negative export price",
			fc_would: "would {action} now",
			fc_used: "plan uses it",
			fc_source: "source: {name}",
			fc_action_L: "charge",
			fc_action_H: "hold",
			fc_action_H0: "hold, solar to the grid",
			fc_action_N: "deliver",
			fc_action_X: "export",
			fc_label: "Forecast",
			fc_stats: "avg. {avg} · lowest {lowat} · highest {at}",
			fc_info: "for information only",
			legend_price_bands: "Price: cheap · normal · dear",
			fc_info_label: "What the forecast in the chart means",
			fc_info_bar_low: "Bar: the price the planner uses, the low side of the forecast.",
			fc_info_bar_mid: "Bar: the price the planner uses, the middle forecast.",
			fc_info_line: "Dashed line: the middle forecast.",
			fc_info_band: "Area: the band from low to high. About 8 in 10 prices fall inside it.",
			fc_info_careful: "The planner is careful and uses the low side of the forecast.",
			fc_old: "Forecast of {when}: {h} hours old at the first forecast quarter.",
			fc_anchor: "Adjusted by {d} to the last known prices, fading over 24 hours.",
			force: "Force charging",
			force_title: "Fill the battery?",
			force_more: "Charges the battery full on the cheapest quarters of the known prices, also when it does not pay. Switches off by itself when the battery is full.",
			force_on: "Charging forced since {time} – until full.",
			force_stop: "Stop",
			force_link: "Fill it anyway",
			force_now: "Charging forced – charging now until full.",
			force_at: "Charging forced – charges from {time} until full.",
			force_at_tomorrow: "Charging forced – charges tomorrow from {time} until full.",
			force_full: "Charging forced – the battery is already full.",
			force_none: "Charging forced, but the plan has no charging quarter within the known prices.",
			force_since: "On since {time}"
		},
		action: {
			standby: "Standby",
			charge: "Charging",
			deliver: "Delivering",
			hold: "Holding",
			hold_export: "Holding, solar to the grid",
			export: "Exporting",
			blocked: "Blocked",
			calibration: "Calibration"
		},
		card: {
			now: "Now",
			tomorrow_at: "after 13:00",
			not_loaded: "ZEPHYR is not loaded.",
			sets_title: "Battery",
			sets_sub: "{sets} sets · {packs} batteries · {kwh} kWh",
			delivering: "delivering",
			charging: "charging",
			idle: "idle",
			cycles: "Cycles",
			cycles_n: "{n} cycles",
			offline: "Offline",
			pack: "Battery {n}",
			name_prices: "ZEPHYR prices and plan",
			desc_prices: "Prices, plan and battery charge, as in the ZEPHYR panel.",
			name_sets: "ZEPHYR sets",
			desc_sets: "Power, charge per battery and cycles per set.",
			opt: {
				title: "Title (empty = default)",
				period: "Period",
				lane: "Lane with actions",
				height: "Chart height",
				packs: "Batteries per set",
				buttons: "Buttons today/tomorrow/48 h"
			},
			prices_short: "Prices",
			now_short: "now",
			today_short: "today",
			tomorrow_short: "tomorrow",
			sets_sub_1: "1 set · {packs} batteries · {kwh} kWh",
			state_del: "Delivering",
			state_chg: "Charging",
			state_idle: "Idle"
		}
	}
};
function zt(e, t, n = {}) {
	let r = (e) => {
		let n = e;
		for (let e of t.split(".")) {
			if (typeof n != "object" || !n) return;
			n = n[e];
		}
		return typeof n == "string" ? n : void 0;
	};
	return (r(Rt[e]) ?? r(Rt.en) ?? t).replace(/\{(\w+)\}/g, (e, t) => t in n ? String(n[t]) : e);
}
// src/zephyr/plan.ts
function Bt(e, t) {
	return Math.max(0, Math.min(100, (e - t.lo) / (t.hi - t.lo) * 100));
}
function Vt(e, t, n) {
	if (!t?.length) return [];
	let r = new Map(t.map((e) => [new Date(e.start).getTime(), e])), i = [], a = [], o = () => {
		if (a.length) {
			let e = (e) => (100 - Bt(e, n)).toFixed(2), t = a.map(({ i: t, f: n }) => `${t + .5},${e(n.buy)}`).join(" "), r = a.map(({ i: t, f: n }) => `${t + .5},${e(n.buy_high)}`), o = a.map(({ i: t, f: n }) => `${t + .5},${e(n.buy_low)}`).reverse();
			i.push({
				line: t,
				band: [...r, ...o].join(" ")
			});
		}
		a = [];
	};
	return e.forEach((e, t) => {
		let n = r.get(new Date(e.start).getTime());
		n ? a.push({
			i: t,
			f: n
		}) : o();
	}), o(), i;
}
function Ht(e) {
	return e.mode === "use" ? "fc_used" : e.compare?.first_action_differs ? "fc_would" : "fc_info";
}
function Ut(e, t, n) {
	if (!e?.length) return [];
	let r = new Set(t.map((e) => U(e.start, n))), i = /* @__PURE__ */ new Map();
	for (let t of e) {
		let e = U(t.start, n);
		r.has(e) || i.set(e, [...i.get(e) ?? [], t]);
	}
	return [...i.entries()].map(([e, t]) => ({
		day: e,
		avg: t.reduce((e, t) => e + t.buy, 0) / t.length,
		max: t.reduce((e, t) => t.buy > e.buy ? t : e),
		min: t.reduce((e, t) => t.buy < e.buy ? t : e)
	}));
}
var U = (e, t) => Nt("en-CA", {
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
	timeZone: t
}).format(new Date(e));
function Wt(e, t) {
	let n = [];
	for (let r of e) {
		let e = U(r.start, t);
		n[n.length - 1] !== e && n.push(e);
	}
	return n;
}
function Gt(e, t, n) {
	if (t === "both") return e;
	let r = Wt(e, n)[t === "today" ? 0 : 1];
	return r ? e.filter((e) => U(e.start, n) === r) : [];
}
function Kt(e, t, n) {
	let r = Wt(e, n)[t];
	return r ? e.filter((e) => U(e.start, n) === r) : [];
}
function qt(e) {
	let t = e.filter((e) => e.buy !== null && !e.indicative);
	if (!t.length) return null;
	let n = t[0], r = t[0], i = 0;
	for (let e of t) {
		let t = e.buy;
		t < n.buy && (n = e), t > r.buy && (r = e), i += t;
	}
	return {
		min: n,
		max: r,
		avg: i / t.length
	};
}
function W(e, t = Date.now()) {
	let n = e.findIndex((e) => !e.past);
	if (n !== 0) return n;
	let r = new Date(e[0].start).getTime();
	return t >= r && t < r + 9e5 ? 0 : -1;
}
function Jt(e) {
	let t = [];
	return e.forEach((e, n) => {
		let r = t[t.length - 1], i = e.empty && !e.past ? "empty" : e.action;
		r && r.action === i && r.past === e.past ? r.count += 1 : t.push({
			action: i,
			past: e.past,
			from: n,
			count: 1
		});
	}), t;
}
function Yt(e) {
	let t = e.flatMap((e) => [e.buy, e.sell !== null && e.sell < 0 ? e.sell : null]).filter((e) => e !== null);
	if (!t.length) return {
		lo: 0,
		hi: .4
	};
	let n = Math.min(0, Math.floor(Math.min(...t) * 20) / 20);
	return {
		lo: n,
		hi: Math.max(n + .05, Math.ceil(Math.max(...t) * 20) / 20)
	};
}
function Xt(e, t) {
	let n = t.hi - t.lo, r = Math.min(e, 0), i = Math.max(e, 0);
	return {
		bottom: (r - t.lo) / n * 100,
		height: Math.max((i - r) / n * 100, .8)
	};
}
function Zt(e, t, n) {
	let r = Nt("en-GB", {
		hour: "2-digit",
		minute: "2-digit",
		hour12: !1,
		timeZone: n
	}), i = [];
	return e.forEach((e, n) => {
		let [a, o] = r.format(new Date(e.start)).split(":").map(Number);
		o === 0 && a % t === 0 && i.push(n);
	}), i;
}
function Qt(e, t) {
	let n = W(e), r = [];
	if (n >= 0 && t !== null) r.push(`${n},${(100 - t).toFixed(1)}`);
	else if (n < 0) {
		let t = e.find((e) => !e.past && e.soc !== null);
		t && t.soc !== null && r.push(`0,${(100 - t.soc).toFixed(1)}`);
	}
	return e.forEach((e, t) => {
		!e.past && e.soc !== null && r.push(`${t + 1},${(100 - e.soc).toFixed(1)}`);
	}), r.join(" ");
}
function $t(e, t) {
	let n = W(e), r = [], i = [];
	return e.forEach((e, t) => {
		e.past && (e.soc === null ? (i.length && r.push(i), i = []) : i.push(`${t + 1},${(100 - e.soc).toFixed(1)}`));
	}), i.length && (n >= 0 && t !== null && i[i.length - 1].startsWith(`${n},`) && i.push(`${n},${(100 - t).toFixed(1)}`), r.push(i)), r.filter((e) => e.length > 1).map((e) => e.join(" "));
}
function en(e) {
	if (!e.some((e) => e.solar !== null)) return null;
	let t = Math.max(.05, ...e.map((e) => e.solar ?? 0));
	return e.map((e) => {
		let n = e.solar ?? 0, r = (e.load ?? 0) + (e.excluded ?? 0) + (e.appliances ?? 0);
		return {
			height: n > 0 ? Math.round(n / t * 1e3) / 10 : 0,
			past: e.past,
			over: n > 0 && e.load !== null && n > r
		};
	});
}
function tn(e, t) {
	return e <= .005 ? null : Math.round((t - e) / e * 100);
}
function nn(e, t) {
	if (!e.length) return [];
	let n = new Date(e[0].start).getTime(), r = e.length, i = [], a = [];
	for (let e of [...t].sort((e, t) => e.start.localeCompare(t.start))) {
		let t = (new Date(e.start).getTime() - n) / 9e5, o = Math.max(.5, e.minutes / 15);
		if (t + o <= 0 || t >= r) continue;
		let s = Math.max(0, t), c = Math.min(r, t + o), l = a.findIndex((e) => e <= s);
		l < 0 && (l = a.length), a[l] = c, i.push({
			name: e.name,
			fixed: e.fixed,
			left: s,
			width: c - s,
			row: l
		});
	}
	return i;
}
function rn(e, t) {
	let n = e.filter((e) => !e.past && e.sell !== null && e.sell < 0);
	if (!n.length) return null;
	let r = Wt(e, t)[0], i = n.some((e) => U(e.start, t) === r), a = n.some((e) => U(e.start, t) !== r);
	return {
		hours: n.length / 4,
		cost: n.reduce((e, t) => e + (t.export_cost ?? 0), 0),
		when: i && a ? "both" : i ? "today" : "tomorrow"
	};
}
var an = .1;
function on(e, t, n = an) {
	let r = /* @__PURE__ */ new Map();
	for (let n of e) {
		if (n.buy === null) continue;
		let e = U(n.start, t), i = r.get(e);
		i ? i.push(n.buy) : r.set(e, [n.buy]);
	}
	let i = new Map([...r].map(([e, t]) => [e, {
		mean: t.reduce((e, t) => e + t, 0) / t.length,
		lo: Math.min(...t),
		hi: Math.max(...t)
	}])), a = /* @__PURE__ */ new Map();
	for (let r of e) {
		if (r.buy === null) continue;
		let e = i.get(U(r.start, t));
		if (!e) continue;
		let o = Math.abs(e.mean) * n, s = e.mean - o, c = e.mean + o;
		e.mean > 0 && r.buy <= s ? a.set(r.start, {
			band: "cheap",
			k: e.lo < s ? (s - r.buy) / (s - e.lo) : 1
		}) : e.mean > 0 && r.buy >= c ? a.set(r.start, {
			band: "dear",
			k: e.hi > c ? (r.buy - c) / (e.hi - c) : 1
		}) : a.set(r.start, {
			band: "mid",
			k: 0
		});
	}
	return a;
}
var sn = ["#65A982", "#238B57"], cn = ["#D77979", "#C74747"];
function ln(e) {
	if (!e || e.band === "mid") return null;
	let t = e.k < .5 ? 0 : 1;
	return (e.band === "cheap" ? sn : cn)[t];
}
function un(e) {
	if (!e.some((e) => e.solar !== null)) return null;
	let t = 0, n = 0;
	for (let r of e) t += r.solar ?? 0, r.past || (n += r.solar ?? 0);
	return {
		total: t,
		rest: n
	};
}
function dn(e, t, n) {
	if (!e.force_charge) return null;
	let r = e.why_notes?.find((e) => e.code === "force_charge_none");
	if (r) return { key: r.cause === "full" ? "force_full" : "force_none" };
	let i = e.force_charge_at;
	if (!i) return { key: "force_on" };
	if (Date.parse(i) <= t) return { key: "force_now" };
	let a = U(new Date(t).toISOString(), n);
	return {
		key: U(i, n) === a ? "force_at" : "force_at_tomorrow",
		at: i
	};
}
// src/zephyr/theme.ts
var fn = o`
  :host {
    --z-charge: #1f5fc4;
    --z-deliver: #f0a04b;
    --z-hold: #a7b0b8;
    --z-empty: #c9ced2;
    --z-export: #16917a;
    --z-import: #c62828;
    --z-solar: #f2c230;
    --z-solar-over: #b5ac5a;
    --z-bar: #8c9792;
  }
`, pn = o`
  :host([dark]) {
    --z-charge: #668eb8;
    --z-deliver: #c18d60;
    --z-hold: #78838c;
    --z-empty: #41494f;
    --z-export: #65a69a;
    --z-import: #ff7a7a;
    --z-solar: #c5ab59;
    --z-solar-over: #a9a16b;
    --z-bar: #858b89;
  }
`;
function G(e) {
	switch (e) {
		case "charge": return "var(--z-charge)";
		case "deliver": return "var(--z-deliver)";
		case "export": return "var(--z-export)";
		case "hold": return "var(--z-hold)";
		case "hold_export": return "linear-gradient(var(--z-export) 0 30%, var(--z-hold) 30% 100%)";
		case "empty": return "var(--z-empty)";
		default: return "var(--z-muted)";
	}
}
// src/zephyr/device-pills.ts
var mn = 9e5;
function hn(e, t, n = .22) {
	let r = e.length;
	if (!r) return {
		columns: [],
		pills: [],
		rows: 0
	};
	let i = Date.parse(e[0].start), a = (e) => (Date.parse(e) - i) / mn, o = [], s = [];
	for (let e of t) {
		let t = null;
		for (let n of e.blocks) {
			let i = a(n.start), s = a(n.end);
			if (Number.isNaN(i) || Number.isNaN(s) || s <= 0 || i >= r || s <= i) continue;
			let c = Math.max(0, i), l = Math.min(r, s);
			o.push({
				kind: e.kind,
				left: c,
				width: l - c
			}), (!t || c < t.left) && (t = {
				start: n.start,
				left: c
			});
		}
		t && s.push({
			d: e,
			...t
		});
	}
	s.sort((e, t) => e.left - t.left);
	let c = [];
	return {
		columns: o,
		pills: s.map(({ d: e, start: t, left: i }) => {
			let a = i / r, o = a + n > 1, s = o ? 1 - n : a, l = c.findIndex((e) => e <= s);
			return l < 0 && (l = c.length), c[l] = s + n, {
				id: e.id,
				name: e.name,
				kind: e.kind,
				start: t,
				left: a * 100,
				right: o,
				row: l
			};
		}),
		rows: c.length
	};
}
// src/zephyr/prices-plan.ts
var gn = "zephyr_control.period", _n = (e, t) => Pt(t, { maximumFractionDigits: 2 }).format(e), vn = [
	["today", "plan.today"],
	["tomorrow", "plan.tomorrow"],
	["both", "plan.both"]
];
function yn() {
	try {
		let e = window.localStorage.getItem(gn);
		return e === "today" || e === "tomorrow" ? e : "both";
	} catch {
		return "both";
	}
}
var K = class extends w {
	constructor(...e) {
		super(...e), this.uiLang = "en", this.locale = "en", this.timeZone = "UTC", this.narrow = !1, this.runs = [], this.devices = [], this.dark = !1, this.embedded = !1, this.opts = {}, this.period = yn(), this.sel = null, this.fcInfo = !1, this.scrolledFor = "";
	}
	tr(e, t = {}) {
		return zt(this.uiLang, e, t);
	}
	pick(e) {
		this.period = e, this.dispatchEvent(new CustomEvent("zephyr-period", {
			detail: e,
			bubbles: !0,
			composed: !0
		})), this.sel = null, this.scrolledFor = "";
		try {
			window.localStorage.setItem(gn, e);
		} catch {}
	}
	updated(e) {
		let t = this.renderRoot.querySelector(".scroll"), n = this.visible(), r = `${this.period}|${this.view?.now ?? ""}`;
		if (!t || t.scrollWidth <= t.clientWidth || this.scrolledFor === r) return;
		this.scrolledFor = r;
		let i = W(n);
		i > 0 && (t.scrollLeft = Math.max(0, i - 8) / n.length * t.scrollWidth);
	}
	visible() {
		return this.view ? Gt(this.view.quarters, this.period, this.timeZone) : [];
	}
	render() {
		let e = this.view;
		if (!e) return v`<section class="card">
        <div class="skeleton" aria-hidden="true"></div>
      </section>`;
		let t = this.visible(), n = Kt(e.quarters, 0, this.timeZone), r = Kt(e.quarters, 1, this.timeZone), i = qt(n), a = qt(r), o = W(e.quarters), s = o >= 0 ? e.quarters[o] : void 0, c = this.period === "today" ? "plan.title_today" : this.period === "tomorrow" ? "plan.title_tomorrow" : "plan.title_both";
		return this.embedded ? this.renderEmbedded(e, t) : v`<section class="card" aria-label=${this.tr("plan.title")}>
      <div class="head">
        <h2>
          ${this.tr("plan.title")} · ${this.tr(c)}
          ${e.price_forecast?.slots.length ? v`<button
                  type="button"
                  class=${this.fcInfo ? "info on" : "info"}
                  aria-expanded=${this.fcInfo ? "true" : "false"}
                  aria-label=${this.tr("plan.fc_info_label")}
                  @click=${() => this.fcInfo = !this.fcInfo}
                >
                  i
                </button>` : x}
        </h2>
        <div class="tabs" role="group" aria-label=${this.tr("plan.period")}>
          ${vn.map(([e, t]) => v`<button
                type="button"
                class=${this.period === e ? "on" : ""}
                aria-pressed=${this.period === e ? "true" : "false"}
                @click=${() => this.pick(e)}
              >
                ${this.tr(t)}
              </button>`)}
        </div>
      </div>
      ${this.fcInfo ? this.forecastInfo(e) : x}
      <div class="prices">
        <div class="cell now">
          <span class="cap"
            >${this.tr("plan.now", { time: s ? H(s.start, this.locale, this.timeZone) : "–" })}</span
          >
          <span class="value"
            >${s?.buy == null ? "–" : B(s.buy, this.locale)}</span
          >
          <span class="sub">${this.tr("plan.per_kwh")}</span>
        </div>
        ${this.statCell(n, i, "plan.today")}
        ${this.statCell(r, a, "plan.tomorrow", !0)}
      </div>
      ${this.notes(e, a)}${this.forecastNotes(e, t)}
      ${t.length ? this.chart(t) : v`<p class="empty">${this.tr("plan.no_quarters")}</p>`}
      ${this.legend(t)}
      <slot></slot>
    </section>`;
	}
	renderEmbedded(e, t) {
		let n = W(e.quarters), r = n >= 0 ? e.quarters[n] : void 0, i = qt(Kt(e.quarters, 0, this.timeZone)), a = qt(Kt(e.quarters, 1, this.timeZone)), o = (e) => e ? `${B(e.min.buy, this.locale)} – ${B(e.max.buy, this.locale)}` : null, s = this.opts.title ?? this.tr("card.prices_short"), c = this.opts.buttons ? v`<div
          class="cbuttons"
          role="group"
          aria-label=${this.tr("plan.period")}
        >
          ${vn.map(([e, t]) => v`<button
                type="button"
                class=${this.period === e ? "on" : ""}
                aria-pressed=${this.period === e ? "true" : "false"}
                @click=${() => this.pick(e)}
              >
                ${this.tr(t)}
              </button>`)}
        </div>` : x;
		return v`<section
      class="card embedded compact"
      aria-label=${s || this.tr("card.prices_short")}
    >
      <div class="chead">
        <div class="ctop">
          <span
            >${s ? v`<b class="ctitle">${s}</b>` : x}
            <span class="cmuted">${this.tr("card.now_short")}</span>
            <b class="cnow"
              >${r?.buy == null ? "–" : B(r.buy, this.locale)}</b
            ></span
          >
          ${c}
        </div>
        <span class="cmuted cranges"
          >${i ? v`${this.tr("card.today_short")} <b>${o(i)}</b>` : x}
          ${i ? " · " : ""}${this.tr("card.tomorrow_short")}
          <b>${o(a) ?? this.tr("card.tomorrow_at")}</b></span
        >
      </div>
      ${t.length ? this.chart(t) : v`<p class="empty">${this.tr("plan.no_quarters")}</p>`}
    </section>`;
	}
	spreadText(e) {
		let t = e.max.buy, n = tn(e.avg, t);
		return n === null ? this.tr("plan.spread", { value: B(t - e.avg, this.locale) }) : this.tr("plan.spread", { value: `${n} %` });
	}
	statCell(e, t, n, r = !1) {
		let i = e.length ? Lt(e[0].start, this.locale, this.timeZone) : "";
		if (!t) return v`<div class="cell">
        <span class="cap">${this.tr(n)} · ${i}</span>
        <span class="value small">${this.tr("plan.unknown")}</span>
        <span class="sub">${r ? this.tr("plan.expected_at") : ""}</span>
      </div>`;
		let a = r && this.view?.tomorrow_known_at ? ` · ${this.tr("plan.known_at", { time: H(this.view.tomorrow_known_at, this.locale, this.timeZone) })}` : "";
		return v`<div class="cell">
      <span class="cap">${this.tr(n)} · ${i}</span>
      <span class="value"
        >${B(t.min.buy, this.locale)} –
        ${B(t.max.buy, this.locale)}<span
          class="spread"
          title=${this.tr("plan.spread_title")}
          >${this.spreadText(t)}</span
        ></span
      >
      <span class="sub"
        >${this.tr("plan.stats", {
			avg: B(t.avg, this.locale),
			low: H(t.min.start, this.locale, this.timeZone),
			high: H(t.max.start, this.locale, this.timeZone)
		})}${a}</span
      >
      ${this.sunLine(e, r)}
    </div>`;
	}
	sunLine(e, t) {
		let n = un(e);
		return n ? v`<span class="sub sun"
      ><span class="dot"></span>${this.tr(t ? "plan.sun_day" : "plan.sun_today", { kwh: V(n.total, this.locale) })}${!t && n.rest > .05 && n.rest < n.total - .05 ? ` · ${this.tr("plan.sun_rest", { kwh: V(n.rest, this.locale) })}` : ""}</span
    >` : x;
	}
	notes(e, t) {
		let n = [], r = dn(e, Date.now(), this.timeZone);
		if (r && e.force_charge && n.push(v`<p
          class="note forced"
          title=${this.tr("plan.force_since", { time: H(e.force_charge, this.locale, this.timeZone) })}
        >
          ${this.tr(`plan.${r.key}`, { time: H(r.at ?? e.force_charge, this.locale, this.timeZone) })}
          <button
            type="button"
            class="link"
            @click=${() => this.dispatchEvent(new CustomEvent("zephyr-force-charge", {
			detail: !1,
			bubbles: !0,
			composed: !0
		}))}
          >
            ${this.tr("plan.force_stop")}
          </button>
        </p>`), e.state === "no_prices" && n.push(v`<p class="note warn">${this.tr("plan.no_prices")}</p>`), e.state === "price_reserve" && n.push(v`<p class="note">${this.tr("plan.reserve")}</p>`), !t && this.period !== "today") {
			let t = e.price_forecast, r = t?.mode === "use" && t.slots.length ? "plan.indicative_forecast" : "plan.indicative";
			n.push(v`<p class="note">
          ${this.tr(r, { name: t?.source?.name ?? "jeroen.nl" })}
        </p>`);
		}
		let i = e.curtail_mode === "curtail_off" ? rn(e.quarters, this.timeZone) : null;
		return i && i.cost >= .01 && n.push(v`<p class="note warn negnote">
          ${this.tr(`plan.neg_${i.when}`, {
			hours: _n(i.hours, this.locale),
			euro: B(i.cost, this.locale)
		})}
          <button
            type="button"
            class="link"
            @click=${() => this.dispatchEvent(new CustomEvent("zephyr-open-settings", {
			detail: "planner:curtail",
			bubbles: !0,
			composed: !0
		}))}
          >
            ${this.tr("plan.neg_link")}
          </button>
        </p>`), n.length ? v`${n}` : x;
	}
	forecastInfo(e) {
		let t = e.price_forecast?.value !== "mid";
		return v`<div class="fcinfo" role="note">
      <p>
        <span class="fsw fbar"></span
        >${this.tr(t ? "plan.fc_info_bar_low" : "plan.fc_info_bar_mid")}
      </p>
      <p><span class="fsw fdash"></span>${this.tr("plan.fc_info_line")}</p>
      <p><span class="fsw fband2"></span>${this.tr("plan.fc_info_band")}</p>
      ${t ? v`<p class="muted">${this.tr("plan.fc_info_careful")}</p>` : x}
    </div>`;
	}
	forecastNotes(e, t) {
		let n = e.price_forecast;
		if (!n || !n.slots.length) return x;
		let r = Ht(n), i = v` · ${this.tr(`plan.${r}`, { action: this.tr(`plan.fc_action_${n.compare?.action_with ?? "H"}`) })} ·
      <span class="src"
        >${this.tr("plan.fc_source", { name: n.source.name })}</span
      >`, a = Ut(n.slots, t, this.timeZone);
		return a.length ? v`${a.map((e, t) => v`<p class="fcline">
          <b
            >${this.tr("plan.fc_label")}
            ${Lt(e.max.start, this.locale, this.timeZone)}</b
          >
          · ${B(e.min.buy, this.locale)} – ${B(e.max.buy, this.locale)} ·
          ${this.tr("plan.fc_stats", {
			avg: B(e.avg, this.locale),
			lowat: H(e.min.start, this.locale, this.timeZone),
			at: H(e.max.start, this.locale, this.timeZone)
		})}${t === a.length - 1 ? i : x}
        </p>`)}` : v`<p class="fcline">
        <b>${this.tr("plan.fc_label")}</b>${i}
      </p>`;
	}
	chart(e) {
		let t = e.length, n = on(this.view?.quarters ?? e, this.timeZone), r = Yt(e), i = e.length ? new Date(e[0].start).getTime() : 0, a = e.length ? new Date(e[t - 1].start).getTime() : 0;
		for (let e of this.view?.price_forecast?.slots ?? []) {
			let t = new Date(e.start).getTime();
			t >= i && t <= a && (r.hi = Math.max(r.hi, Math.ceil(e.buy_high * 20) / 20));
		}
		let o = W(e), s = (e) => `${(e / t * 100).toFixed(3)}%`, c = Wt(e, this.timeZone).length > 1 ? new Date(Kt(e, 1, this.timeZone)[0].start).getTime() : null, l = c === null ? -1 : e.findIndex((e) => new Date(e.start).getTime() >= c), u = hn(e, this.devices, this.narrow ? .12 : .17), d = u.rows * 26, f = this.embedded, ee = Zt(e, f ? this.period === "both" ? 12 : 6 : this.period === "both" ? 6 : 3, this.timeZone), te = this.sel !== null && this.sel < t ? this.sel : null, p = Qt(e, this.view?.soc_now ?? null), ne = $t(e, this.view?.soc_now ?? null), re = r.lo < 0 ? (0 - r.lo) / (r.hi - r.lo) * 100 : null;
		return v`<div class="scroll">
      <div
        class="chart ${t > 100 ? "wide" : ""} ${f ? "compact" : ""}"
        style="--pills-h:${d ? d + 30 : 0}px"
      >
        ${u.pills.length ? v`<div class="pills" style="height:${d}px">
              ${u.pills.map((e) => v`<span
                  class="pill"
                  style="${e.right ? "right:0" : `left:${e.left.toFixed(3)}%`};top:${e.row * 26}px"
                  >${k(e.kind, 18)}${e.name}${this.narrow ? x : v` · ${H(e.start, this.locale, this.timeZone)}`}</span
                >`)}
            </div>` : x}
        <div class="axis left" aria-hidden="true">
          <span>${B(r.hi, this.locale)}</span
          ><span>${B((r.hi + r.lo) / 2, this.locale)}</span
          ><span>${B(r.lo, this.locale)}</span>
        </div>
        <div class="axis right" aria-hidden="true">
          <span>100 %</span><span>50 %</span><span>0 %</span>
        </div>
        <div
          class="plot"
          tabindex="0"
          role="img"
          aria-label=${this.summary(e)}
          @pointermove=${(e) => this.hover(e, t)}
          @pointerleave=${() => this.sel = null}
          @keydown=${(e) => this.key(e, t, o)}
          @blur=${() => this.sel = null}
        >
          ${u.columns.map((e) => v`<div
              class="col"
              style="left:${s(e.left)};width:${s(e.width)};background:var(--z-k-${e.kind}, var(--z-accent))"
            ></div>`)}
          <div class="grid" style="top:0"></div>
          <div class="grid" style="top:50%"></div>
          ${re === null ? x : v`<div class="zero" style="bottom:${re}%"></div>`}
          ${e.map((e, t) => {
			if (e.buy === null) return x;
			let i = Xt(e.buy, r), a = `bar${e.past ? " past" : ""}${e.indicative ? " ind" : ""}${t === o ? " cur" : ""}${t === te ? " focus" : ""}`, c = t === o || t === te ? null : ln(n.get(e.start)), l = e.sell !== null && e.sell < 0 ? Xt(e.sell, r) : null;
			return v`<div
                class=${a}
                style="left:${s(t)};width:${s(1)};bottom:${i.bottom}%;height:${i.height}%${c ? `;--bar:${c}` : ""}"
              ></div>
              ${l ? v`<div class=${`neg${e.past ? " past" : ""}`} style="left:${s(t)};width:${s(1)};bottom:${l.bottom}%;height:${l.height}%"></div>` : x}
              ${(e.curtail_kwh ?? 0) > 0 ? v`<span class="cut" style="left:${s(t + .5)}" title=${this.tr("plan.curtail_mark")}></span>` : x}`;
		})}
          <svg
            viewBox="0 0 ${t} 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            ${Vt(e, this.view?.price_forecast?.slots, r).map((e) => y`<polygon class="fband" points=${e.band}></polygon><polyline class="fline" points=${e.line}></polyline>`)}
            ${ne.map((e) => y`<polyline class="halo" points=${e}></polyline><polyline class="soc measured" points=${e}></polyline>`)}
            ${p ? y`<polyline class="halo" points=${p}></polyline><polyline class="soc" points=${p}></polyline>` : x}
          </svg>
          ${l > 0 ? v`<div class="split" style="left:${s(l)}"></div>
                  <span class="dayname" style="left:calc(${s(l)} + 6px)"
                    >${Lt(e[l].start, this.locale, this.timeZone)}</span
                  >` : x}
          ${o >= 0 ? v`<div class="nowline" style="left:${s(o)}"></div>
                  <span class="nowpill" style="left:${s(o)}"
                    >${this.tr("plan.now_short")}</span
                  >` : x}
          ${te === null ? x : this.tooltip(e[te], te, t)}
        </div>
        <div
          class="band"
          aria-hidden="true"
          ?hidden=${this.embedded && this.opts.lane === !1}
        >
          ${Jt(e).map((e) => v`<div
                class=${e.past ? "seg past" : "seg"}
                style="flex:${e.count} 1 0;background:${e.action ? G(e.action) : "transparent"}"
              ></div>`)}
        </div>
        ${this.embedded ? x : v`${this.sun(e)} ${this.runLane(e)}`}
        <div class="ticks" aria-hidden="true">
          ${ee.map((t) => v`<span style="left:${s(t)}">${H(e[t].start, this.locale, this.timeZone)}</span>`)}
        </div>
      </div>
    </div>`;
	}
	runLane(e) {
		let t = nn(e, this.runs);
		if (!t.length) return x;
		let n = e.length;
		return v`<div
      class="runlane"
      style="height:${(Math.max(...t.map((e) => e.row)) + 1) * 20}px"
      aria-label=${this.tr("plan.runs_label")}
    >
      ${t.map((e) => v`<div
            class="run"
            style="left:${(e.left / n * 100).toFixed(3)}%;width:${(e.width / n * 100).toFixed(3)}%;top:${e.row * 20}px"
            title=${e.name}
          >
            ${e.fixed ? "🔒 " : ""}${e.name}
          </div>`)}
    </div>`;
	}
	sun(e) {
		let t = en(e);
		return t ? v`<div class="sunlane" aria-hidden="true">
      ${t.map((e) => v`<div class="sq">
            ${e.height > 0 ? v`<i class=${`${e.past ? "" : "fut"}${e.over ? " over" : ""}`} style="height:${e.height}%"></i>` : x}
          </div>`)}
    </div>` : x;
	}
	hover(e, t) {
		let n = e.currentTarget.getBoundingClientRect(), r = Math.floor((e.clientX - n.left) / n.width * t);
		this.sel = Math.max(0, Math.min(t - 1, r));
	}
	key(e, t, n) {
		let r = e.shiftKey ? 4 : 1;
		if (e.key === "ArrowRight") this.sel = Math.min(t - 1, (this.sel ?? Math.max(n, 0)) + r);
		else if (e.key === "ArrowLeft") this.sel = Math.max(0, (this.sel ?? Math.max(n, 0)) - r);
		else if (e.key === "Escape") this.sel = null;
		else return;
		e.preventDefault();
	}
	tooltip(e, t, n) {
		let r = (t + .5) / n * 100, i = (r > 60 ? "right" : "left") == "left" ? `left:calc(${r}% + 10px)` : `right:calc(${100 - r}% + 10px)`, a = e.action ? (e.empty && !e.past ? this.tr("plan.tip_empty") : this.tr(`action.${e.action}`)) + (e.past ? ` (${this.tr("plan.actual")})` : e.indicative ? ` (${this.tr("plan.indicative_short")})` : "") : e.past ? this.tr("plan.no_record") : null;
		return v`<div class="tip" role="status" style=${i}>
      <strong
        >${Lt(e.start, this.locale, this.timeZone)}
        ${H(e.start, this.locale, this.timeZone)}</strong
      >
      ${e.buy === null ? v`<span>${this.tr("plan.unknown")}</span>` : v`<span
                >${this.tr("plan.tip_buy", { price: B(e.buy, this.locale) })}</span
              >
              <span class=${e.sell !== null && e.sell < 0 ? "negtext" : ""}
                >${this.tr("plan.tip_sell", { price: B(e.sell, this.locale) })}</span
              >
              ${(e.curtail_kwh ?? 0) > 0 ? v`<span
                      >${this.tr("plan.tip_curtail", {
			price: B(e.sell, this.locale),
			kwh: V(e.curtail_kwh ?? 0, this.locale, 1)
		})}</span
                    >` : (e.export_cost ?? 0) > 0 ? v`<span
                        >${this.tr("plan.tip_export_cost", { euro: B(e.export_cost ?? 0, this.locale) })}</span
                      >` : x}`}
      ${a ? v`<span>${a}</span>` : x}
      ${e.soc === null ? x : v`<span>${this.tr(e.past ? "plan.tip_soc_past" : "plan.tip_soc", { soc: It(e.soc, this.locale) })}</span>`}
      ${e.solar !== null && e.load !== null ? v`<span
              >${this.tr(e.past ? "plan.tip_energy_past" : "plan.tip_energy", {
			solar: V(e.solar, this.locale, 2),
			load: V(e.load, this.locale, 2)
		})}</span
            >` : x}
      ${e.excluded ? v`<span>${this.tr("plan.tip_airco", { kwh: V(e.excluded, this.locale, 2) })}</span>` : x}
      ${e.appliances ? v`<span>${this.tr("plan.tip_appliances", { kwh: V(e.appliances, this.locale, 2) })}</span>` : x}
    </div>`;
	}
	summary(e) {
		let t = qt(e);
		return t ? this.tr("plan.aria", {
			low: B(t.min.buy, this.locale),
			low_time: H(t.min.start, this.locale, this.timeZone),
			high: B(t.max.buy, this.locale),
			high_time: H(t.max.start, this.locale, this.timeZone)
		}) : this.tr("plan.title");
	}
	legend(e = []) {
		let t = e.some((e) => e.sell !== null && e.sell < 0), n = (e, t, n = "sw") => v`<span class="li"
        ><span class=${n} style="background:${e}"></span
        >${this.tr(t)}</span
      >`;
		return v`<div class="legend">
      <span class="li"
        ><span
          class="sw"
          style="background:${ln({
			band: "cheap",
			k: .6
		})}"
        ></span
        ><span class="sw" style="background:var(--z-bar)"></span
        ><span
          class="sw"
          style="background:${ln({
			band: "dear",
			k: .6
		})}"
        ></span
        >${this.tr("plan.legend_price_bands")}</span
      >
      ${n(G("charge"), "action.charge")}
      ${n(G("deliver"), "action.deliver")}
      ${n(G("hold"), "action.hold")}
      ${n(G("export"), "action.export")}
      ${e.some((e) => e.action === "hold_export") ? n(G("hold_export"), "action.hold_export") : x}
      ${e.some((e) => e.empty && !e.past) ? n(G("empty"), "plan.legend_empty") : x}
      ${n("var(--z-solar)", "plan.legend_solar")}
      ${n("var(--z-solar-over)", "plan.legend_solar_over")}
      ${t ? n("var(--z-red, #d64545)", "plan.legend_negative") : x}
      <span class="li"
        ><span class="line solid"></span
        >${this.tr("plan.legend_soc_past")}</span
      >
      <span class="li"
        ><span class="line"></span>${this.tr("plan.legend_soc")}</span
      >
      <span class="li">${this.tr("plan.legend_past")}</span>
    </div>`;
	}
	static {
		this.styles = [
			fn,
			pn,
			o`
      .pills {
        position: relative;
        margin-bottom: 30px;
      }
      .pill {
        position: absolute;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 2px 8px 2px 3px;
        border-radius: 999px;
        background: var(--z-card);
        border: 1px solid var(--z-border);
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
        transform: translateX(-12px);
      }
      .pill[style^="right"] {
        transform: none;
      }
      .pill svg {
        position: static;
        width: auto;
        height: auto;
      }
      .col {
        position: absolute;
        top: 0;
        bottom: 0;
        opacity: 0.28;
        pointer-events: none;
      }
      :host {
        display: block;
        min-width: 0;
      }
      h2 .info {
        margin-left: 6px;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        border: 1px solid var(--z-accent, #7fa7dc);
        background: transparent;
        color: var(--z-accent, #7fa7dc);
        font: italic 600 12px/1 serif;
        cursor: pointer;
        vertical-align: 2px;
      }
      h2 .info.on {
        background: var(--z-accent-soft, rgba(127, 167, 220, 0.2));
      }
      .fcinfo {
        background: var(--z-accent-soft, rgba(127, 167, 220, 0.12));
        border-radius: 8px;
        padding: 8px 12px;
        margin: 0 0 10px;
        font-size: 12.5px;
      }
      .fcinfo p {
        margin: 3px 0;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .fcinfo .muted {
        color: var(--z-muted);
      }
      .fcinfo .fsw {
        flex: none;
        width: 18px;
        height: 10px;
        border-radius: 2px;
      }
      .fcinfo .fsw.fbar {
        background: var(--z-bar);
        opacity: 0.55;
      }
      .fcinfo .fsw.fdash {
        height: 0;
        border-top: 2px dashed var(--z-text);
        border-radius: 0;
      }
      .fcinfo .fsw.fband2 {
        background: var(--z-accent, #7fa7dc);
        opacity: 0.3;
      }
      .card {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 16px;
        padding: 20px 24px 18px;
        display: flex;
        flex-direction: column;
        gap: 16px;
        color: var(--z-text);
        font-family: var(--z-font);
      }
      .sun .dot {
        display: inline-block;
        width: 8px;
        height: 8px;
        border-radius: 2px;
        background: var(--z-sun, #f2c94c);
        margin-right: 6px;
        vertical-align: 0;
      }
      .spread {
        margin-left: 10px;
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--z-info-bg);
        font-family: var(--z-font);
        font-size: 12px;
        font-weight: 600;
        vertical-align: middle;
        white-space: nowrap;
      }
      .chart.compact {
        padding: 20px 0 0 0;
      }
      .chart.compact .axis,
      .chart.compact .nowpill {
        display: none;
      }
      .chart.compact .band {
        height: 5px;
        margin-top: 4px;
      }
      .chart.compact .ticks span {
        font-size: 10px;
      }
      /* Period buttons in the header, right of the price now (mock A, 04-12). */
      .ctop {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 6px 8px;
        flex-wrap: wrap;
      }
      .cbuttons {
        display: inline-flex;
        padding: 2px;
        border-radius: 999px;
        background: var(--z-track);
      }
      .cbuttons button {
        min-height: 26px;
        padding: 0 10px;
        border: 0;
        border-radius: 999px;
        background: none;
        color: var(--z-muted);
        font: inherit;
        font-size: 12px;
        cursor: pointer;
      }
      .cbuttons button.on {
        background: var(--z-text);
        color: var(--z-on-text, #111);
        font-weight: 600;
      }
      .chead {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .ctitle {
        font-size: 14px;
        margin-right: 6px;
      }
      .cmuted {
        color: var(--z-muted);
        font-size: 12px;
      }
      .cmuted b {
        color: var(--z-text);
      }
      .cnow {
        font-family: var(--z-font-head);
        font-size: 20px;
        font-variant-numeric: tabular-nums;
      }
      .card.embedded {
        background: none;
        border: 0;
        border-radius: 0;
        padding: 0;
        gap: 10px;
      }
      .band[hidden] {
        display: none;
      }
      .skeleton {
        height: 320px;
        border-radius: 12px;
        background: var(--z-track);
      }
      .head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      h2 {
        margin: 0;
        font-family: var(--z-font-head);
        font-size: 20px;
      }
      .tabs {
        display: flex;
        gap: 4px;
        padding: 4px;
        border-radius: 999px;
        background: var(--z-bg);
        border: 1px solid var(--z-border);
      }
      .tabs button {
        min-height: 36px;
        padding: 0 16px;
        border: 0;
        border-radius: 999px;
        background: transparent;
        color: var(--z-text);
        font: inherit;
        font-size: 14px;
        cursor: pointer;
      }
      .tabs button.on {
        background: var(--z-text);
        color: var(--z-on-text);
        font-weight: 600;
      }
      .tabs button:focus-visible,
      .plot:focus-visible {
        outline: 2px solid var(--z-charge);
        outline-offset: 2px;
      }
      .prices {
        display: flex;
        flex-wrap: wrap;
        border: 1px solid var(--z-border);
        border-radius: 12px;
        overflow: hidden;
      }
      .cell {
        flex: 1 1 220px;
        padding: 12px 16px;
        display: flex;
        flex-direction: column;
        gap: 2px;
        border-left: 1px solid var(--z-border);
        margin-left: -1px;
      }
      .cell.now {
        flex: 1 1 150px;
        background: var(--z-bg);
      }
      .cap {
        font-size: 12px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: var(--z-muted);
      }
      .value {
        font-family: var(--z-font-head);
        font-size: 22px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
      .value.small {
        font-size: 18px;
      }
      .sub {
        font-size: 13px;
        color: var(--z-muted);
        font-variant-numeric: tabular-nums;
      }
      .note {
        margin: 0;
        padding: 10px 14px;
        border-radius: 10px;
        background: var(--z-info-bg);
        font-size: 14px;
        line-height: 1.5;
      }
      .note.forced {
        border-color: color-mix(in srgb, var(--z-charge) 50%, transparent);
      }
      .note.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .empty {
        margin: 0;
        color: var(--z-muted);
      }
      .scroll {
        overflow-x: auto;
        overflow-y: visible;
      }
      .chart {
        position: relative;
        padding: 26px 44px 0 52px;
      }
      .axis {
        position: absolute;
        top: calc(26px + var(--pills-h, 0px));
        height: var(--z-plot-h, 220px);
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        font-size: 12px;
        color: var(--z-muted);
        font-variant-numeric: tabular-nums;
      }
      .axis.left {
        left: 0;
        width: 46px;
        text-align: right;
      }
      .axis.right {
        right: 0;
        width: 40px;
        white-space: nowrap;
      }
      .plot {
        position: relative;
        height: var(--z-plot-h, 220px);
        border-bottom: 1px solid var(--z-border);
        touch-action: pan-x;
      }
      .grid {
        position: absolute;
        left: 0;
        right: 0;
        border-top: 1px dashed var(--z-border);
      }
      .zero {
        position: absolute;
        left: 0;
        right: 0;
        border-top: 1px solid var(--z-muted);
      }
      .bar {
        position: absolute;
        box-sizing: border-box;
        border-left: 0.5px solid var(--z-card);
        background: var(--bar, var(--z-bar));
      }
      .bar.past {
        opacity: 0.4;
      }
      .fline {
        fill: none;
        stroke: var(--z-text);
        stroke-width: 1.5px;
        stroke-dasharray: 4 3;
        vector-effect: non-scaling-stroke;
      }
      .fband {
        fill: var(--z-text);
        opacity: 0.08;
        stroke: none;
      }
      .fcline {
        margin: -4px 2px 0;
        font-size: 12px;
        line-height: 1.5;
        color: var(--z-muted);
        font-variant-numeric: tabular-nums;
      }
      .fcline b {
        color: var(--z-text);
        font-weight: 600;
      }
      .fcline .src {
        font-size: 9px;
        opacity: 0.8;
      }
      .bar.ind {
        /* Forecast quarters: the same colour, fainter (no stripes; the dashed line shows the forecast). */
        opacity: 0.45;
      }
      .bar.cur {
        background: var(--z-text);
        opacity: 1;
      }
      .bar.focus {
        background: var(--z-charge);
        opacity: 1;
      }
      svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
        pointer-events: none;
      }
      .halo,
      .soc {
        fill: none;
        stroke-linejoin: round;
        vector-effect: non-scaling-stroke;
      }
      .halo {
        stroke: var(--z-card);
        stroke-width: 7;
      }
      .soc {
        stroke: var(--z-text);
        stroke-width: 3;
        stroke-dasharray: 6 5;
      }
      .soc.measured {
        stroke-dasharray: none;
        opacity: 0.7;
      }
      .split {
        position: absolute;
        top: -20px;
        bottom: 0;
        border-left: 1px solid var(--z-border);
      }
      .dayname {
        position: absolute;
        top: -22px;
        font-size: 12px;
        font-weight: 600;
        color: var(--z-muted);
        white-space: nowrap;
      }
      .nowline {
        position: absolute;
        top: -8px;
        bottom: 0;
        border-left: 2px solid var(--z-text);
        pointer-events: none;
      }
      .nowpill {
        position: absolute;
        top: -26px;
        transform: translateX(-50%);
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--z-text);
        color: var(--z-on-text);
        font-size: 11px;
        font-weight: 600;
        pointer-events: none;
      }
      .tip {
        position: absolute;
        top: 8px;
        z-index: 2;
        min-width: 170px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-card);
        border: 1px solid var(--z-border);
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
        display: flex;
        flex-direction: column;
        gap: 2px;
        font-size: 13px;
        font-variant-numeric: tabular-nums;
        pointer-events: none;
      }
      .band {
        display: flex;
        height: 14px;
        margin-top: 6px;
        border-radius: 4px;
        overflow: hidden;
        background: var(--z-track);
      }
      .seg + .seg {
        /* A subtle edge between the blocks instead of patterns. */
        box-shadow: inset 1px 0 0 var(--z-card);
      }
      .seg.past {
        opacity: 0.4;
      }
      .neg {
        position: absolute;
        background: var(--z-red, #d64545);
        opacity: 0.8;
        border-radius: 0 0 2px 2px;
      }
      .neg.past {
        opacity: 0.35;
      }
      .cut {
        position: absolute;
        bottom: 2px;
        width: 10px;
        height: 10px;
        margin-left: -5px;
        border-radius: 2px;
        background:
          linear-gradient(
            135deg,
            transparent 42%,
            var(--z-red, #d64545) 42% 58%,
            transparent 58%
          ),
          var(--z-solar);
        opacity: 0.9;
      }
      .negtext {
        color: var(--z-red, #d64545);
        font-weight: 600;
      }
      .negnote {
        display: flex;
        flex-wrap: wrap;
        gap: 6px 12px;
        align-items: center;
      }
      button.link {
        border: 0;
        background: none;
        padding: 0;
        font: inherit;
        font-weight: 700;
        color: inherit;
        text-decoration: underline;
        cursor: pointer;
      }
      .runlane {
        position: relative;
        margin-top: 4px;
      }
      .run {
        position: absolute;
        height: 16px;
        border-radius: 5px;
        background: color-mix(in srgb, var(--z-charge) 22%, transparent);
        border: 1px solid color-mix(in srgb, var(--z-charge) 60%, transparent);
        color: var(--z-text);
        font-size: 10.5px;
        line-height: 14px;
        padding: 0 4px;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        box-sizing: border-box;
      }
      .sunlane {
        display: flex;
        align-items: flex-end;
        height: 18px;
        margin-top: 2px;
        border-radius: 3px;
        overflow: hidden;
        background: var(--z-track);
      }
      .sq {
        flex: 1 1 0;
        height: 100%;
        display: flex;
        align-items: flex-end;
      }
      .sq i {
        display: block;
        width: 100%;
        background: var(--z-solar);
      }
      .sq i.fut {
        opacity: 0.55;
      }
      .sq i.over {
        background: var(--z-solar-over);
      }
      .ticks {
        position: relative;
        height: 22px;
      }
      .ticks span {
        position: absolute;
        top: 5px;
        transform: translateX(-50%);
        font-size: 11px;
        color: var(--z-muted);
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .ticks span:first-child {
        transform: none;
      }
      .legend {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 16px;
        font-size: 13px;
        color: var(--z-muted);
      }
      .li {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .sw {
        width: 14px;
        height: 14px;
        border-radius: 3px;
        display: inline-block;
      }
      .line {
        width: 18px;
        border-top: 3px dashed var(--z-text);
        display: inline-block;
      }
      .line.solid {
        border-top-style: solid;
        opacity: 0.7;
      }
      @media (max-width: 700px) {
        .card {
          padding: 16px;
        }
        /* Scroll sideways; the chart starts 2 hours before now (see updated()). */
        .chart {
          min-width: 680px;
        }
        .chart.wide {
          min-width: 1300px;
        }
        /* A dashboard card fits its column: no scrolling. */
        .card.embedded .chart,
        .card.embedded .chart.wide {
          min-width: 0;
        }
      }
    `
		];
	}
};
I([T({ attribute: !1 })], K.prototype, "view", void 0), I([T({ attribute: !1 })], K.prototype, "uiLang", void 0), I([T()], K.prototype, "locale", void 0), I([T()], K.prototype, "timeZone", void 0), I([T({ type: Boolean })], K.prototype, "narrow", void 0), I([T({ attribute: !1 })], K.prototype, "runs", void 0), I([T({ attribute: !1 })], K.prototype, "devices", void 0), I([T({
	type: Boolean,
	reflect: !0
})], K.prototype, "dark", void 0), I([T({ type: Boolean })], K.prototype, "embedded", void 0), I([T({ attribute: !1 })], K.prototype, "opts", void 0), I([T({ attribute: !1 })], K.prototype, "period", void 0), I([E()], K.prototype, "sel", void 0), I([E()], K.prototype, "fcInfo", void 0), K = I([A("zephyr-control-prices-plan")], K);
async function bn(e) {
	if (!e.callWS) return { kind: "unsupported" };
	try {
		let t = await e.callWS({ type: "zephyr_control/plan_view" });
		return t && Array.isArray(t.quarters) ? {
			kind: "ok",
			view: t,
			at: Date.now()
		} : { kind: "unknown" };
	} catch (e) {
		return Je(e) === "unknown_command" ? { kind: "unsupported" } : { kind: "unknown" };
	}
}
function xn(e) {
	let t = e?.plan_view;
	return t && Array.isArray(t.quarters) ? t : null;
}
function Sn(e) {
	return Ot(e).map((e) => ({
		id: e.id,
		name: e.name,
		kind: e.kind,
		blocks: e.times
	}));
}
// src/dialog.ts
var q = class extends w {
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
				this.preview = Je(t) === "preview_unsupported" ? { kind: "none" } : {
					kind: "error",
					text: D(t)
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
			this.error = P(this.language, "failed", { error: D(e) });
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
		return t ? v`
      <div class="scrim" @click=${this.close}></div>
      <div class="box" role="dialog" aria-modal="true" aria-labelledby="title">
        <h2 id="title">${P(e, "dialog.title", { name: t.name })}</h2>
        <div class="two">
          <label
            >${P(e, "dialog.earliest")}
            <input
              type="time"
              .value=${this.earliest}
              @change=${(e) => {
			this.earliest = e.target.value, this.ask();
		}}
            />${this.earliest ? x : v`<span class="hint">${P(e, "dialog.earliest_hint")}</span>`}</label
          >
          <label
            >${P(e, "dialog.done_by")}
            <input
              type="time"
              .value=${this.doneBy}
              @change=${(e) => {
			this.doneBy = e.target.value, this.ask();
		}}
            />${this.doneBy ? x : v`<span class="hint">${P(e, "dialog.done_by_hint")}</span>`}</label
          >
        </div>
        <label
          >${P(e, "dialog.runs")}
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
		].map((n) => v`<option value=${n} ?selected=${n === this.runs}>
                  ${P(e, "dialog.run_n", { n })}${n === 1 ? this.learned(t) : ""}
                </option>`)}
          </select>
        </label>
        ${this.proposal()}
        ${this.error ? v`<div class="note bad">${this.error}</div>` : x}
        <div class="actions">
          <button class="quiet" @click=${this.close}>
            ${P(e, "dialog.cancel")}
          </button>
          <button class="main" ?disabled=${this.busy} @click=${this.plan}>
            ${this.planLabel()}
          </button>
        </div>
      </div>
    ` : v``;
	}
	learned(e) {
		let t = e.profile;
		if (!t) return "";
		let n = [];
		return t.duration_min !== null && n.push(P(this.language, "dialog.minutes", { n: t.duration_min })), t.energy_kwh !== null && n.push(P(this.language, "dialog.kwh", { n: ot(t.energy_kwh, this.locale, 1) })), n.length ? ` (${P(this.language, "dialog.learned", { what: n.join(", ") })})` : "";
	}
	planLabel() {
		let e = this.preview, t = e.kind === "ok" ? j(e.preview.start, this.locale) : null;
		return t ? P(this.language, "dialog.plan_at", { time: t }) : P(this.language, "dialog.plan");
	}
	proposal() {
		let e = this.language, t = this.preview;
		if (t.kind === "none") return x;
		if (t.kind === "asking") return v`<div class="proposal muted">${P(e, "dialog.asking")}</div>`;
		if (t.kind === "error") return v`<div class="note bad">${P(e, "failed", { error: t.text })}</div>`;
		let n = t.preview, r = j(n.start, this.locale), i = j(n.finish, this.locale), a = n.cost_eur !== null && n.cost_now_eur !== null && n.cost_now_eur > n.cost_eur ? n.cost_now_eur - n.cost_eur : null, o = [];
		return n.solar_share !== null && n.solar_share >= .05 && o.push(P(e, "dialog.solar", { pct: Math.round(n.solar_share * 100) })), a !== null && o.push(P(e, "dialog.cheaper", { amount: N(a, this.locale) })), v`<div class="proposal">
      <span class="muted small">${P(e, "dialog.proposal")}</span>
      <div class="stats">
        ${r ? Cn(P(e, "label.start"), r) : x}
        ${i ? Cn(P(e, "label.finish"), i) : x}
        ${n.cost_eur === null ? x : Cn(P(e, "label.cost"), N(n.cost_eur, this.locale))}
      </div>
      ${!n.reachable && this.doneBy ? v`<span class="warn-text"
            >${P(e, "dialog.unreachable", { time: this.doneBy })}</span
          >` : o.length ? v`<span class="good-text">${o.join("; ")}.</span>` : x}
    </div>`;
	}
	static {
		this.styles = [F, o`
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
      .hint {
        font-size: 12px;
        color: var(--z-muted);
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
I([T({ attribute: !1 })], q.prototype, "hass", void 0), I([T({ attribute: !1 })], q.prototype, "appliance", void 0), I([T({ attribute: !1 })], q.prototype, "language", void 0), I([T({
	type: Boolean,
	reflect: !0
})], q.prototype, "dark", void 0), I([E()], q.prototype, "earliest", void 0), I([E()], q.prototype, "doneBy", void 0), I([E()], q.prototype, "runs", void 0), I([E()], q.prototype, "preview", void 0), I([E()], q.prototype, "busy", void 0), I([E()], q.prototype, "error", void 0), q = I([A("zephyr-control-plan-dialog")], q);
function Cn(e, t) {
	return v`<div class="stat">
    <span class="muted small">${e}</span><span class="value">${t}</span>
  </div>`;
}
var wn = "appliance", Tn = /* @__PURE__ */ new Set([
	"running_w",
	"confirm_within",
	"start_grace",
	"power_entity"
]);
function En(e) {
	let t = e.selector ?? {};
	return "text" in t ? "text" : "time" in t ? "time" : "number" in t ? "number" : "select" in t ? "choice" : "device" in t ? "device" : "entity" in t ? "entity" : "unknown";
}
function Dn(e) {
	let t = e.selector?.select?.options;
	return Array.isArray(t) ? t.map((e) => {
		if (typeof e == "string") return {
			value: e,
			label: null
		};
		let { value: t, label: n } = e;
		return {
			value: String(t),
			label: typeof n == "string" && n !== "" ? n : null
		};
	}) : [];
}
function On(e) {
	let t = e.selector?.number?.unit_of_measurement;
	return typeof t == "string" ? t : null;
}
function kn(e) {
	return e.description?.suggested_value ?? e.default ?? "";
}
function An(e) {
	return Tn.has(e.name) ? !e.required || kn(e) !== "" : !1;
}
function jn(e) {
	return e === "entities" ? 3 : e === "user" ? 1 : 2;
}
function Mn(e, t) {
	let n = {};
	for (let r of e) {
		let e = t[r.name];
		if (e != null && e !== "") {
			if (En(r) === "number") {
				let t = Number(e);
				Number.isNaN(t) || (n[r.name] = t);
			} else En(r) === "time" ? n[r.name] = /^\d{1,2}:\d{2}$/.test(String(e)) ? `${e}:00` : e : n[r.name] = e;
		}
	}
	return n;
}
function Nn(e) {
	let t = /^(\d{1,2}):(\d{2})/.exec(String(e ?? ""));
	return t ? `${t[1].padStart(2, "0")}:${t[2]}` : "";
}
function Pn(e, t, n) {
	return Object.values(e.devices ?? {}).filter((e) => !t || (e.config_entries ?? []).some((e) => n[e] === t)).map((e) => ({
		id: e.id,
		name: e.name_by_user || e.name || e.id
	})).sort((e, t) => e.name.localeCompare(t.name));
}
function Fn(e, t) {
	let n = t ?? {}, r = Array.isArray(n.include_entities) ? n.include_entities : null, i = [].concat(n.domain ?? []).map(String).filter(Boolean), a = [].concat(n.device_class ?? []).map(String).filter(Boolean);
	return (r ?? Object.keys(e.states)).filter((t) => {
		let n = e.states[t];
		return !(!r && !n || i.length && !i.includes(t.split(".")[0]) || a.length && !a.includes(String(n?.attributes.device_class ?? "")));
	}).map((t) => ({
		id: t,
		name: String(e.states[t]?.attributes.friendly_name ?? t)
	})).sort((e, t) => e.name.localeCompare(t.name));
}
var In = "config/config_entries/subentries/flow";
function Ln(e, t) {
	return e.callApi("POST", In, {
		handler: [t, wn],
		show_advanced_options: !1
	});
}
function Rn(e, t, n) {
	return e.callApi("POST", In, {
		handler: [t, wn],
		show_advanced_options: !1,
		source: "reconfigure",
		subentry_id: n
	});
}
function zn(e, t, n) {
	return e.callApi("POST", `${In}/${t}`, n);
}
function Bn(e, t) {
	return e.callApi("DELETE", `${In}/${t}`);
}
function Vn(e, t, n) {
	return e.callWS({
		type: "config_entries/subentries/delete",
		entry_id: t,
		subentry_id: n
	});
}
async function Hn(e) {
	let t = await e.callWS({ type: "config_entries/get" }), n = {};
	for (let e of t) n[e.entry_id] = e.domain;
	return {
		controlEntryId: t.find((e) => e.domain === "zephyr_control")?.entry_id ?? null,
		domains: n
	};
}
// src/flow-dialog.ts
var Un = /* @__PURE__ */ new Set(["home_connect", "miele"]), J = class extends w {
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
				this.show(this.subentryId ? await Rn(this.hass, this.entryId, this.subentryId) : await Ln(this.hass, this.entryId));
			} catch (e) {
				this.error = P(this.language, "failed", { error: D(e) });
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
		for (let t of e.data_schema ?? []) n[t.name] = kn(t);
		this.values = n, this.open = Object.keys(e.errors ?? {}).some((t) => (e.data_schema ?? []).some((e) => e.name === t && An(e))), this.updateComplete.then(() => this.renderRoot.querySelector("input, select, button.chip")?.focus());
	}
	async next() {
		if (!this.hass || !this.step) return;
		let e = this.step.data_schema ?? [];
		this.step.step_id === "user" && (this.name = String(this.values.name ?? ""), this.adapter = String(this.values.adapter ?? "")), this.busy = !0, this.error = "";
		try {
			this.show(await zn(this.hass, this.step.flow_id, Mn(e, this.values)));
		} catch (e) {
			this.error = P(this.language, "failed", { error: D(e) });
		} finally {
			this.busy = !1;
		}
	}
	async cancel() {
		if (this.step && !this.done && this.hass) try {
			await Bn(this.hass, this.step.flow_id);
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
		return Un.has(this.adapter) ? 3 : 2;
	}
	label(e) {
		let t = `flow.field.${e}`, n = P(this.language, t, { adapter: P(this.language, `flow.option.adapter.${this.adapter}`) });
		return n === t ? e : n;
	}
	hint(e) {
		let t = `flow.hint.${e}`, n = P(this.language, t);
		return n === t ? null : n;
	}
	optionLabel(e, t) {
		let n = `flow.option.${e}.${t.value}`, r = P(this.language, n);
		return r === n ? t.label ?? t.value : r;
	}
	errorFor(e) {
		if (!e) return null;
		let t = `flow.error.${e}`, n = P(this.language, t);
		return n === t ? e : n;
	}
	render() {
		let e = this.language, t = this.step, n = t?.step_id, r = n === "reconfigure", i = jn(n), a = r || n === "entities" || n === "details" && !Un.has(this.adapter), o = t?.data_schema ?? [], s = o.filter((e) => !An(e)), c = o.filter((e) => An(e)), l = t?.errors ?? {};
		return v`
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
          ${t && !r ? v`<span class="muted small"
                >${P(e, "flow.step", {
			n: i,
			total: this.total
		})}</span
              >` : x}
          <h2 id="title">
            ${P(e, `flow.title.${n ?? "user"}`, { name: this.name })}
          </h2>
        </div>
        ${n === "entities" ? v`<div class="note">${P(e, "flow.entities_note")}</div>` : x}
        ${s.map((e) => this.field(e, l[e.name]))}
        ${c.length ? v`<details ?open=${this.open} @toggle=${(e) => this.open = e.target.open}>
              <summary>${P(e, "flow.advanced")}</summary>
              <div class="advanced">
                ${c.map((e) => this.field(e, l[e.name]))}
              </div>
            </details>` : x}
        ${l.base ? v`<div class="note bad">${this.errorFor(l.base)}</div>` : x}
        ${this.error ? v`<div class="note bad">${this.error}</div>` : x}
        <div class="actions">
          <button type="button" class="quiet" @click=${() => this.cancel()}>
            ${P(e, "flow.cancel")}
          </button>
          <button type="submit" class="main" ?disabled=${this.busy || !t}>
            ${P(e, r ? "flow.save" : a ? "flow.add" : "flow.next")}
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
		let n = this.values[e.name], r = this.hint(e.name), i = this.errorFor(t), a = this.label(e.name), o = v`${r ? v`<span class="hint">${r}</span>` : x}${i ? v`<span class="field-error">${i}</span>` : x}`, s = En(e);
		if (s === "choice") {
			let t = Dn(e);
			return t.length <= 4 ? v`<div class="field" role="group" aria-label=${a}>
          <span>${a}</span>
          <div class="chips">
            ${t.map((t) => v`<button
                type="button"
                class="chip ${t.value === n ? "on" : ""}"
                aria-pressed=${t.value === n ? "true" : "false"}
                @click=${() => this.set(e.name, t.value)}
              >
                ${this.optionLabel(e.name, t)}
              </button>`)}
          </div>
          ${o}
        </div>` : this.select(e, a, t.map((t) => ({
				id: t.value,
				name: this.optionLabel(e.name, t)
			})), o);
		}
		if (s === "device") {
			let t = e.selector?.device?.integration;
			return this.select(e, a, Pn(this.hass, typeof t == "string" ? t : void 0, this.entryDomains), o);
		}
		if (s === "entity") return this.select(e, a, Fn(this.hass, e.selector?.entity), o);
		let c = s === "number" ? On(e) : null;
		return v`<label class="field">
      <span>${a}</span>
      <span class="input-wrap">
        <input
          type=${s === "time" ? "time" : s === "number" ? "number" : "text"}
          .value=${s === "time" ? Nn(n) : String(n ?? "")}
          ?required=${!!e.required && s !== "time"}
          @input=${(t) => this.set(e.name, t.target.value)}
        />${c ? v`<span class="unit">${c}</span>` : x}
      </span>
      ${o}
    </label>`;
	}
	select(e, t, n, r) {
		let i = String(this.values[e.name] ?? "");
		return v`<label class="field">
      <span>${t}</span>
      <select
        @change=${(t) => this.set(e.name, t.target.value)}
      >
        <option value="" ?selected=${i === ""}>
          ${e.required ? P(this.language, "flow.choose") : P(this.language, "flow.none")}
        </option>
        ${n.map((e) => v`<option value=${e.id} ?selected=${e.id === i}>${e.name}</option>`)}
      </select>
      ${r}
    </label>`;
	}
	static {
		this.styles = [F, o`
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
I([T({ attribute: !1 })], J.prototype, "hass", void 0), I([T({ attribute: !1 })], J.prototype, "language", void 0), I([T({ attribute: !1 })], J.prototype, "entryId", void 0), I([T({ attribute: !1 })], J.prototype, "subentryId", void 0), I([T({ attribute: !1 })], J.prototype, "applianceName", void 0), I([T({ attribute: !1 })], J.prototype, "entryDomains", void 0), I([T({
	type: Boolean,
	reflect: !0
})], J.prototype, "dark", void 0), I([E()], J.prototype, "step", void 0), I([E()], J.prototype, "values", void 0), I([E()], J.prototype, "busy", void 0), I([E()], J.prototype, "error", void 0), I([E()], J.prototype, "open", void 0), J = I([A("zephyr-control-flow-dialog")], J);
// src/settings.ts
var Wn = v`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>`, Gn = "control-changed", Y = class extends w {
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
			let e = await Hn(this.hass);
			this.entryId = e.controlEntryId, this.domains = e.domains, this.adding && this.openAdd();
		} catch (e) {
			this.error = P(this.language, "failed", { error: D(e) });
		}
	}
	openAdd() {
		this.entryId && (this.dialog = {
			subentryId: "",
			name: ""
		});
	}
	changed() {
		this.dispatchEvent(new CustomEvent(Gn, {
			bubbles: !0,
			composed: !0
		}));
	}
	async removeOne(e) {
		if (this.hass && this.entryId) {
			this.error = "";
			try {
				await Vn(this.hass, this.entryId, e.id), this.changed();
			} catch (e) {
				this.error = P(this.language, "failed", { error: D(e) });
			} finally {
				this.asking = null;
			}
		}
	}
	render() {
		let e = this.language, t = !!this.hass?.user?.is_admin, n = this.data?.appliances ?? [], r = this.data?.link;
		return v`
      <section class="card">
        <div class="head">
          <h2>${P(e, "settings.appliances")}</h2>
          ${t ? v`<button class="main" ?disabled=${!this.entryId} @click=${this.openAdd}>
                ${Wn}${P(e, "settings.add")}
              </button>` : x}
        </div>
        ${t ? x : v`<div class="muted">${P(e, "settings.admin_only")}</div>`}
        ${n.map((n) => this.row(e, n, t))}
        ${this.error ? v`<div class="note bad">${this.error}</div>` : x}
      </section>
      <section class="card">
        <h2>${P(e, "settings.link")}</h2>
        <div class="facts">
          <div class="fact">
            <span class="muted small">${P(e, "settings.link_state")}</span>
            <span
              >${r?.state === "ok" ? P(e, "settings.link_ok") : r ? P(e, `link.${r.state}`) : "—"}</span
            >
          </div>
          <div class="fact">
            <span class="muted small">${P(e, "settings.zephyr")}</span>
            <span>${r?.zephyr_version ?? "—"}</span>
          </div>
          <div class="fact">
            <span class="muted small">${P(e, "settings.control")}</span>
            <span>${this.controlVersion ?? "—"}</span>
          </div>
        </div>
      </section>
      ${this.dialog && this.entryId ? v`<zephyr-control-flow-dialog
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
          ></zephyr-control-flow-dialog>` : x}
    `;
	}
	row(e, t, n) {
		let r = [P(e, `kind.${t.kind}`)];
		t.done_by && r.push(P(e, "settings.ready_by", { time: t.done_by }));
		let i = this.asking === t.id;
		return v`<div class="row">
      <div class="what">
        <span class="name"
          >${t.name}
          ${t.mode === "shadow" ? v`<span class="chip warn">${P(e, "settings.shadow")}</span>` : x}</span
        >
        <span class="muted small">${r.join(" · ")}</span>
      </div>
      ${n && !i ? v`<button @click=${() => this.dialog = {
			subentryId: t.id,
			name: t.name
		}}>
              ${P(e, "settings.change")}
            </button>
            <button class="quiet" @click=${() => this.asking = t.id}>
              ${P(e, "settings.remove")}
            </button>` : x}
      ${i ? v`<div class="ask">
            <span>${P(e, "settings.remove_ask", { name: t.name })}</span>
            <button @click=${() => this.asking = null}>${P(e, "settings.remove_no")}</button>
            <button class="danger" @click=${() => this.removeOne(t)}>
              ${P(e, "settings.remove_yes")}
            </button>
          </div>` : x}
    </div>`;
	}
	static {
		this.styles = [F, o`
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
I([T({ attribute: !1 })], Y.prototype, "hass", void 0), I([T({ attribute: !1 })], Y.prototype, "language", void 0), I([T({ attribute: !1 })], Y.prototype, "data", void 0), I([T({ attribute: !1 })], Y.prototype, "controlVersion", void 0), I([T({
	type: Boolean,
	reflect: !0
})], Y.prototype, "dark", void 0), I([T({ type: Boolean })], Y.prototype, "adding", void 0), I([E()], Y.prototype, "entryId", void 0), I([E()], Y.prototype, "domains", void 0), I([E()], Y.prototype, "dialog", void 0), I([E()], Y.prototype, "asking", void 0), I([E()], Y.prototype, "error", void 0), Y = I([A("zephyr-control-settings")], Y);
// src/charger-control.ts
var Kn = "zephyr_control";
function qn(e, t) {
	for (let n of Object.values(e.entities ?? {})) if (n.platform === Kn && n.translation_key === t) return n.entity_id;
	return null;
}
async function Jn(e, t, n) {
	try {
		await e.callWS(t);
	} catch (e) {
		if (Je(e) !== "unknown_command") throw e;
		await n();
	}
}
function Yn(e, t, n) {
	return Jn(e, {
		type: `${Kn}/charger_mode`,
		charger_id: t,
		mode: n
	}, async () => {
		let t = qn(e, "charge_mode");
		if (!t) throw Error("charge_mode");
		await e.callService("select", "select_option", {
			entity_id: t,
			option: n
		});
	});
}
function Xn(e, t, n, r, i) {
	let a = {
		type: `${Kn}/charger_goal`,
		charger_id: t
	};
	return n && (a.ready_by = n), r !== null && (a.goal = r), Jn(e, a, async () => {
		if (n) {
			let t = qn(e, "ready_by");
			if (!t) throw Error("ready_by");
			await e.callService("time", "set_value", {
				entity_id: t,
				time: `${n}:00`
			});
		}
		if (r !== null) {
			let t = qn(e, i === "%" ? "goal_soc" : "goal_kwh");
			if (!t) throw Error("goal");
			await e.callService("number", "set_value", {
				entity_id: t,
				value: r
			});
		}
	});
}
// src/charger-dialog.ts
var X = class extends w {
	constructor(...e) {
		super(...e), this.language = "en", this.charger = null, this.dark = !1, this.readyBy = "", this.goal = "", this.busy = !1, this.error = "", this.onKey = (e) => {
			e.key === "Escape" && this.close();
		};
	}
	connectedCallback() {
		super.connectedCallback(), this.readyBy = it(this.charger?.ready_by ?? null) ?? this.charger?.default_ready_by ?? "", this.goal = this.charger?.goal == null ? "" : String(this.charger.goal), this.addEventListener("keydown", this.onKey);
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
		let t = it(e.ready_by), n = this.goal === "" ? null : Number(this.goal);
		this.busy = !0, this.error = "";
		try {
			await Xn(this.hass, e.id, this.readyBy && this.readyBy !== t ? this.readyBy : null, n !== null && !Number.isNaN(n) && n !== e.goal ? n : null, e.goal_unit), this.close();
		} catch (e) {
			this.error = P(this.language, "failed", { error: D(e) });
		} finally {
			this.busy = !1;
		}
	}
	render() {
		let e = this.language, t = this.charger?.goal_unit === "%";
		return v`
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
        <h2 id="title">${P(e, "charger.dialog.title")}</h2>
        <div class="two">
          <label
            >${P(e, "charger.dialog.ready_by")}
            <input
              type="time"
              .value=${this.readyBy}
              @input=${(e) => this.readyBy = e.target.value}
          /></label>
          <label
            >${P(e, t ? "charger.dialog.goal_soc" : "charger.dialog.goal_kwh")}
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
        ${t ? x : v`<div class="quick">
              ${[
			10,
			20,
			40
		].map((e) => v`<button
                  type="button"
                  class="chip ${String(e) === this.goal ? "on" : ""}"
                  @click=${() => this.goal = String(e)}
                >
                  +${e} kWh
                </button>`)}
            </div>`}
        <div class="info">${P(e, "charger.dialog.replan")}</div>
        ${this.error ? v`<div class="note bad">${this.error}</div>` : x}
        <div class="actions">
          <button type="button" class="quiet" @click=${this.close}>
            ${P(e, "charger.dialog.cancel")}
          </button>
          <button type="submit" class="main" ?disabled=${this.busy}>
            ${P(e, "charger.dialog.save")}
          </button>
        </div>
      </form>
    `;
	}
	static {
		this.styles = [F, o`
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
I([T({ attribute: !1 })], X.prototype, "hass", void 0), I([T({ attribute: !1 })], X.prototype, "language", void 0), I([T({ attribute: !1 })], X.prototype, "charger", void 0), I([T({
	type: Boolean,
	reflect: !0
})], X.prototype, "dark", void 0), I([E()], X.prototype, "readyBy", void 0), I([E()], X.prototype, "goal", void 0), I([E()], X.prototype, "busy", void 0), I([E()], X.prototype, "error", void 0), X = I([A("zephyr-control-charger-dialog")], X);
// src/charger.ts
var Zn = v`<svg class="icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4" y="3" width="11" height="18" rx="2" /><path d="M7 7h5" /><path d="M10.5 10 8 14h3l-2 4" /><path d="M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-2-2" /></svg>`, Z = class extends w {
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
				await Yn(this.hass, this.charger.id, e);
			} catch (e) {
				this.chosen = null, this.error = P(this.language, "failed", { error: D(e) });
			} finally {
				this.busy = !1;
			}
		}
	}
	render() {
		let e = this.charger, t = this.data;
		if (!e || !t) return v``;
		let n = this.language, r = this.locale, i = e.state !== "idle", a = i ? e.connected_at ? P(n, "charger.connected_at", { time: j(e.connected_at, r) ?? "" }) : null : e.last_session?.energy_kwh == null ? null : P(n, "charger.last_session", {
			energy: O(e.last_session.energy_kwh, r) ?? "",
			time: j(e.last_session.finished_at ?? null, r) ?? ""
		}), o = e.state === "blocked" ? this.chosen : this.chosen ?? e.mode, s = tt(e.power_w, r), c = et(e), l = nt(t.now, t.horizon_end, e.blocks), u = rt(t.now, t.horizon_end, e.ready_by), d = it(e.ready_by) ?? e.default_ready_by ?? null;
		return v`
      <section class="card">
        <div class="head">
          ${Zn}
          <div class="title">
            <h2>${e.name}</h2>
            ${a ? v`<span class="muted small">${a}</span>` : x}
          </div>
          <span class="chip ${Xe(e)}">${P(n, Ze(e))}</span>
        </div>
        ${$e(e).filter((e) => e.key === "charger.reason.other_captain").map((t) => this.note(t.key, t.tone, e, d))}
        ${i && s ? v`<div class="power">
              <span class="big">${s}</span>
              <span class="muted"
                >${e.mode === "solar" ? P(n, "charger.solar_surplus") : e.target_w && e.state !== "blocked" ? P(n, "charger.of_planned", { power: tt(e.target_w, r) ?? "" }) : P(n, "charger.now")}</span
              >
            </div>` : x}
        ${i ? x : v`<span class="muted small">${P(n, "charger.on_connect")}</span>`}
        <div class="modes" role="group" aria-label=${P(n, "charger.modes")}>
          ${Ye.map((e) => v`<button
              class="mode ${e === o ? "on" : ""}"
              aria-pressed=${e === o ? "true" : "false"}
              ?disabled=${this.busy}
              @click=${() => this.mode(e)}
            >
              ${P(n, `charger.mode.${e}`)}
            </button>`)}
        </div>
        ${i && (e.mode === "plan" || e.mode === "solar") ? v`<div class="session">
              <span
                >${d ? v`<b>${P(n, "charger.ready_by", { time: d })}</b>` : x}${d && e.goal !== null ? " · " : ""}${e.goal === null ? x : v`<b>${e.goal_unit === "%" ? P(n, "charger.goal_soc", { n: e.goal }) : P(n, "charger.goal_kwh", { n: e.goal })}</b>`}</span
              >
              <button class="small-btn" @click=${() => this.adjusting = !0}>
                ${P(n, "charger.adjust")}
              </button>
            </div>` : x}
        ${i ? x : v`<span class="muted small"
              >${d ? P(n, "charger.connect_hint", { time: d }) : P(n, "charger.connect_hint_plain")}</span
            >`}
        ${$e(e).filter((e) => e.key !== "charger.reason.other_captain").map((t) => this.note(t.key, t.tone, e, d))}
        ${i && c !== null ? v`<div class="progress">
              <div class="progress-text">
                <span
                  >${P(n, "charger.charged_of", {
			charged: O(e.charged_kwh, r) ?? "",
			total: O((e.charged_kwh ?? 0) + (e.remaining_kwh ?? 0), r) ?? ""
		})}</span
                ><span class="muted">${c}%</span>
              </div>
              <div class="track"><div class="fill" style="width:${c}%"></div></div>
            </div>` : x}
        ${i ? this.stats(e) : x}
        ${l.length || i && u !== null ? v`<div class="bar-wrap" aria-hidden="true">
              <div class="bar">
                ${l.map((t) => v`<div
                      class="span ${e.mode === "solar" ? "solar" : ""}"
                      style="left:${t.from * 100}%;width:${Math.max(.8, (t.to - t.from) * 100)}%"
                    ></div>`)}
                <div class="mark now"></div>
                ${u === null ? x : v`<div class="mark goal" style="left:${u * 100}%"></div>`}
              </div>
              <div class="ticks">${this.ticks(t)}</div>
              <div class="legend muted">
                <span><i class="swatch ${e.mode === "solar" ? "solar" : ""}"></i>${P(n, e.mode === "solar" ? "charger.legend_solar" : "charger.legend_plan")}</span>
                ${u === null ? x : v`<span><i class="goal-line"></i>${P(n, "charger.legend_ready")}</span>`}
              </div>
            </div>` : x}
        ${this.error ? v`<div class="note bad">${this.error}</div>` : x}
      </section>
      ${this.adjusting ? v`<zephyr-control-charger-dialog
            .hass=${this.hass}
            .language=${n}
            .charger=${e}
            ?dark=${this.dark}
            @closed=${() => this.adjusting = !1}
          ></zephyr-control-charger-dialog>` : x}
    `;
	}
	note(e, t, n, r) {
		let i = n.goal === null ? "" : n.goal_unit === "%" ? `${n.goal}%` : O(n.goal, this.locale) ?? "";
		return v`<div class="note ${t}">
      ${P(this.language, e, {
			goal: i,
			time: r ?? ""
		})}
    </div>`;
	}
	stats(e) {
		let t = this.language, n = this.locale, r = [], i = (e, t) => {
			t && r.push(v`<div class="stat"><span class="muted small">${e}</span><span class="value">${t}</span></div>`);
		};
		return i(P(t, "charger.remaining"), O(e.remaining_kwh, n)), e.mode === "plan" && (i(P(t, "charger.planned"), O(e.planned_kwh, n)), i(P(t, "charger.cost"), e.cost_eur === null ? null : N(e.cost_eur, n)), e.reachable !== null && i(P(t, "charger.on_time"), P(t, e.reachable ? "charger.yes" : "charger.no"))), r.length ? v`<div class="stats">${r}</div>` : x;
	}
	ticks(e) {
		let t = Date.parse(e.now), n = Date.parse(e.horizon_end), r = [v`<span style="left:0">${P(this.language, "label.now")}</span>`], i = new Date(t);
		i.setMinutes(0, 0, 0), i.setHours(Math.ceil((i.getHours() + 1) / 6) * 6);
		for (let e = i.getTime(); e < n; e += 216e5) {
			let i = (e - t) / (n - t);
			i > .08 && i < .86 && r.push(v`<span class="mid" style="left:${i * 100}%">${M(e, this.locale)}</span>`);
		}
		return r.push(v`<span style="right:0">${M(n, this.locale)}</span>`), r;
	}
	static {
		this.styles = [F, o`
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
I([T({ attribute: !1 })], Z.prototype, "hass", void 0), I([T({ attribute: !1 })], Z.prototype, "language", void 0), I([T({ attribute: !1 })], Z.prototype, "data", void 0), I([T({ attribute: !1 })], Z.prototype, "charger", void 0), I([T({
	type: Boolean,
	reflect: !0
})], Z.prototype, "dark", void 0), I([E()], Z.prototype, "busy", void 0), I([E()], Z.prototype, "error", void 0), I([E()], Z.prototype, "adjusting", void 0), I([E()], Z.prototype, "chosen", void 0), Z = I([A("zephyr-control-charger")], Z);
// src/climate-rules.ts
var Qn = [
	"plan",
	"solar",
	"shadow",
	"off"
];
function $n(e) {
	return e.state === "boosting" ? e.control === "sg_ready" ? {
		key: "climate.chip.sg_3",
		tone: "good"
	} : e.control === "switch" ? {
		key: "climate.chip.on",
		tone: "good"
	} : {
		key: "climate.chip.boosting",
		tone: "good"
	} : e.state === "blocked" ? {
		key: "climate.chip.blocked",
		tone: "warn"
	} : e.reason === "other_state" ? {
		key: "climate.chip.other_state",
		tone: "warn"
	} : e.reason === "other_captain" ? {
		key: "climate.chip.other_captain",
		tone: "warn"
	} : e.state === "off" || e.mode === "off" ? {
		key: "climate.chip.off",
		tone: "neutral"
	} : e.reason === "device_off" ? {
		key: "climate.chip.device_off",
		tone: "neutral"
	} : e.state === "shadow" ? {
		key: "climate.chip.shadow",
		tone: "neutral"
	} : e.state === "planned" ? {
		key: "climate.chip.planned",
		tone: "info"
	} : e.mode === "solar" ? {
		key: "climate.chip.wait_sun",
		tone: "neutral"
	} : {
		key: "climate.chip.idle",
		tone: "neutral"
	};
}
function er(e) {
	if (e.state === "blocked") return {
		key: "climate.note.blocked",
		tone: "warn"
	};
	switch (e.reason) {
		case "other_state": return {
			key: e.control === "sg_ready" ? "climate.note.other_state_sg" : "climate.note.other_state_switch",
			tone: "warn"
		};
		case "other_captain": return {
			key: "climate.note.other_captain",
			tone: "warn"
		};
		case "device_off": return {
			key: e.kind === "airco" ? "climate.note.device_off_airco" : "climate.note.device_off",
			tone: "info"
		};
		case "at_limit": return {
			key: "climate.note.at_limit",
			tone: "info"
		};
		case "grid_limit": return {
			key: "climate.note.grid_limit",
			tone: "warn"
		};
		case "no_zephyr": return {
			key: "climate.note.no_zephyr",
			tone: "bad"
		};
	}
	return e.mode === "solar" && e.state !== "boosting" ? {
		key: "climate.note.solar",
		tone: "info"
	} : null;
}
function tr(e, t) {
	let n = Date.parse(t);
	for (let t of [...e.blocks].sort((e, t) => e.start.localeCompare(t.start))) {
		let e = Date.parse(t.start);
		if (!(Date.parse(t.end) <= n)) return {
			start: t.start,
			end: t.end,
			now: e <= n
		};
	}
	return null;
}
function nr(e) {
	return `climate.sg.${e}`;
}
// src/climate.ts
var rr = "zephyr_control";
function ir(e, t, n) {
	let r = Object.values(e.devices ?? {}).find((e) => (e.identifiers ?? []).some(([e, n]) => e === rr && n === t));
	if (!r) return null;
	for (let t of Object.values(e.entities ?? {})) if (t.platform === rr && t.device_id === r.id && t.translation_key === n) return t.entity_id;
	return null;
}
async function ar(e, t, n) {
	try {
		await e.callWS({
			type: `${rr}/climate_mode`,
			climate_id: t,
			mode: n
		});
	} catch (r) {
		if (Je(r) !== "unknown_command") throw r;
		let i = ir(e, t, "boost_mode");
		if (!i) throw Error("boost_mode");
		await e.callService("select", "select_option", {
			entity_id: i,
			option: n
		});
	}
}
var Q = class extends w {
	constructor(...e) {
		super(...e), this.language = "en", this.climate = null, this.now = "", this.dark = !1, this.busy = !1, this.error = "";
	}
	get locale() {
		return this.hass?.locale?.language ?? this.hass?.language ?? "en";
	}
	deg(e) {
		return e == null ? null : `${ot(e, this.locale, e % 1 ? 1 : 0)} °C`;
	}
	async mode(e) {
		if (this.hass && this.climate && e !== this.climate.mode) {
			this.busy = !0, this.error = "";
			try {
				await ar(this.hass, this.climate.id, e);
			} catch (e) {
				this.error = D(e);
			} finally {
				this.busy = !1;
			}
		}
	}
	render() {
		let e = this.climate;
		if (!e) return x;
		let t = this.language, n = $n(e), r = er(e), i = tr(e, this.now || (/* @__PURE__ */ new Date()).toISOString()), a = [P(t, `climate.kind.${e.kind}`)];
		if (e.control === "sg_ready") a.push("SG-ready");
		else if (e.control === "switch") a.push(P(t, "climate.switch"));
		else if (e.hvac && e.hvac !== "off") {
			let n = `climate.hvac.${e.hvac}`, r = P(t, n);
			a.push(r === n ? e.hvac : r);
		}
		return e.ready_by && (e.state === "planned" || e.state === "boosting") && a.push(P(t, "climate.ready_by", { time: j(e.ready_by, this.locale) ?? "" })), v`<section class="card">
      <div class="head">
        ${k(e.kind)}
        <div class="title">
          <h3>${e.name}</h3>
          <span class="muted small">${a.join(" · ")}</span>
        </div>
        <span class="chip ${n.tone}">${P(t, n.key)}</span>
      </div>
      ${r ? v`<div class="note ${r.tone}">
            ${P(t, r.key, {
			limit: this.deg(e.setpoint) ?? "",
			n: e.sg_state ?? "",
			state: e.sg_state ? P(t, nr(e.sg_state)).toLowerCase() : "",
			until: j(e.blocked_until, this.locale) ?? ""
		})}
          </div>` : x}
      ${this.body(e, i)}
      <div class="modes" role="group" aria-label=${P(t, "climate.modes")}>
        ${Qn.map((n) => v`<button
            class="mode ${n === e.mode ? "on" : ""}"
            aria-pressed=${n === e.mode ? "true" : "false"}
            ?disabled=${this.busy}
            @click=${() => this.mode(n)}
          >
            ${P(t, `climate.mode.${n}`)}
          </button>`)}
      </div>
      ${this.error ? v`<div class="note bad">${P(t, "failed", { error: this.error })}</div>` : x}
      ${this.stats(e, i)}
    </section>`;
	}
	body(e, t) {
		let n = this.language;
		if (e.control === "sg_ready") return e.sg_state ? v`<div class="sg" role="list">
        ${[
			1,
			2,
			3,
			4
		].map((t) => v`<div role="listitem" class="sg-row ${t === e.sg_state ? "on" : ""}" aria-current=${t === e.sg_state ? "true" : "false"}>
            <span class="sg-n">${t}</span>${P(n, nr(t))}
          </div>`)}
      </div>` : x;
		if (e.control === "switch") {
			if (e.switch_on === null) return x;
			let r = e.switch_on && e.state === "boosting" && t?.now ? j(t.end, this.locale) : null;
			return v`<div class="temp">
        <span class="muted small">${P(n, "climate.switch_label")}</span>
        <span class="big"
          >${P(n, e.switch_on ? "climate.on" : "climate.off")}${r ? v` <span class="muted small plain">${P(n, "climate.until_by_control", { time: r })}</span>` : x}</span
        >
      </div>`;
		}
		let r = e.control === "water_heater", i = this.deg(e.current_temperature), a = this.deg(e.state === "boosting" && e.base_setpoint !== null ? e.base_setpoint : e.setpoint), o = e.state === "boosting" ? this.deg(e.boost_setpoint) : null;
		return !i && !a ? x : v`<div class="temps">
      ${i ? v`<div class="temp">
            <span class="muted small">${P(n, r ? "climate.water_now" : "climate.now")}</span>
            <span class="big">${i}</span>
          </div>` : x}
      ${a ? v`<div class="temp">
            <span class="muted small">${P(n, r ? "climate.target" : "climate.setpoint")}</span>
            <span class="row"
              ><span class="big">${a}</span>${o ? v`<span class="muted" aria-hidden="true">→</span><span class="big good">${o}</span
                    ><span class="muted small">${P(n, "climate.boost")}</span>` : x}</span
            >
          </div>` : x}
    </div>`;
	}
	stats(e, t) {
		let n = this.language, r = this.locale, i = [], a = O(e.planned_kwh ?? e.boost_kwh, r);
		return a && e.mode !== "off" && i.push([P(n, "climate.boost_today"), a]), t && !t.now && i.push([P(n, "climate.next"), `${j(t.start, r)} – ${j(t.end, r)}`]), e.cost_eur !== null && e.cost_eur !== void 0 && i.push([P(n, "label.cost"), N(e.cost_eur, r)]), i.length ? v`<div class="stats">
      ${i.map(([e, t]) => v`<div class="stat"><span class="muted small">${e}</span><span class="value">${t}</span></div>`)}
    </div>` : x;
	}
	static {
		this.styles = [F, o`
      :host {
        display: block;
        min-width: 0;
      }
      .card {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 16px 18px;
        display: grid;
        gap: 12px;
        color: var(--z-text);
        font-family: var(--z-font);
      }
      .head {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .title {
        flex: 1;
        display: grid;
        gap: 2px;
        min-width: 0;
      }
      h3 {
        margin: 0;
        font-size: 16px;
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
        color: var(--z-info-text);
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
      .temps {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 8px 28px;
      }
      .temp {
        display: grid;
        gap: 2px;
      }
      .row {
        display: flex;
        align-items: baseline;
        gap: 8px;
      }
      .big {
        font: 600 26px var(--z-font-head);
      }
      .big .plain {
        font: 400 14px var(--z-font);
      }
      .good {
        color: var(--z-good-text);
      }
      .sg {
        display: grid;
        gap: 6px;
      }
      .sg-row {
        display: flex;
        gap: 8px;
        align-items: center;
        font-size: 13px;
        color: var(--z-muted);
      }
      .sg-row.on {
        color: var(--z-text);
        font-weight: 600;
      }
      .sg-n {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        background: var(--z-track);
      }
      .sg-row.on .sg-n {
        background: var(--z-good-bg);
        color: var(--z-good-text);
      }
      .modes {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
        gap: 6px;
      }
      .mode {
        min-height: 40px;
        padding: 0 6px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        font-size: 14px;
        cursor: pointer;
        white-space: nowrap;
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
      .stats {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 24px;
      }
      .stat {
        display: grid;
        gap: 2px;
      }
      .value {
        font-size: 17px;
        font-weight: 600;
      }
    `];
	}
};
I([T({ attribute: !1 })], Q.prototype, "hass", void 0), I([T({ attribute: !1 })], Q.prototype, "language", void 0), I([T({ attribute: !1 })], Q.prototype, "climate", void 0), I([T({ attribute: !1 })], Q.prototype, "now", void 0), I([T({
	type: Boolean,
	reflect: !0
})], Q.prototype, "dark", void 0), I([E()], Q.prototype, "busy", void 0), I([E()], Q.prototype, "error", void 0), Q = I([A("zephyr-control-climate")], Q);
// src/logo.ts
var or = "M7.49 20.82C7.49 20.80 8.19 19.78 8.72 19.03C9.95 17.30 11.04 15.73 11.20 15.46C11.22 15.42 11.16 15.41 10.83 15.43C9.35 15.51 8.52 15.56 8.36 15.56L8.18 15.56L8.30 15.41C8.41 15.27 8.92 14.62 10.90 12.10L11.51 11.31L12.59 10.73C14.08 9.94 15.54 9.18 15.58 9.18C15.62 9.18 14.06 11.25 12.81 12.85L12.24 13.59L13.96 13.60L15.69 13.62L14.68 14.58C11.88 17.25 7.47 21.07 7.49 20.82ZM20.20 20.70C19.98 20.62 19.80 20.48 19.70 20.32L19.61 20.16L17.30 20.16L14.99 20.16L14.90 20.05C14.77 19.91 14.78 19.76 14.91 19.63L15.01 19.53L17.31 19.53L19.62 19.53L19.69 19.40C19.99 18.81 20.88 18.78 21.20 19.35L21.31 19.53L22.09 19.53L22.86 19.53L22.95 19.62C23.07 19.74 23.07 19.94 22.94 20.07L22.85 20.16L22.08 20.16L21.31 20.16L21.24 20.28C21.05 20.64 20.57 20.83 20.20 20.70ZM17.01 18.71C16.81 18.65 16.63 18.51 16.51 18.31L16.40 18.14L15.65 18.14C14.91 18.14 14.91 18.14 14.82 18.05C14.66 17.89 14.67 17.66 14.85 17.53C14.94 17.46 15.01 17.46 15.69 17.45L16.43 17.43L16.52 17.28C16.78 16.88 17.32 16.75 17.76 16.98C17.91 17.06 18.10 17.25 18.14 17.37C18.16 17.44 18.18 17.44 20.51 17.45L22.87 17.46L22.97 17.57C23.11 17.73 23.11 17.90 22.97 18.03L22.87 18.14L20.53 18.14L18.20 18.14L18.15 18.24C18.00 18.61 17.44 18.85 17.01 18.71ZM20.17 16.59C19.90 16.49 19.62 16.23 19.62 16.09C19.62 16.05 19.09 16.04 17.35 16.04C15.86 16.04 15.06 16.03 15.01 16.01C14.79 15.89 14.80 15.49 15.03 15.39C15.10 15.36 15.70 15.35 17.35 15.35L19.57 15.35L19.69 15.16C19.88 14.87 20.08 14.77 20.45 14.77C20.82 14.77 21.03 14.87 21.22 15.16L21.33 15.33L22.10 15.35L22.87 15.36L22.95 15.46C23.07 15.61 23.07 15.81 22.93 15.94L22.83 16.04L22.08 16.04L21.34 16.04L21.24 16.20C21.02 16.55 20.55 16.72 20.17 16.59ZM5.90 13.92C5.38 13.87 4.80 13.71 4.34 13.48C4.07 13.34 3.72 13.14 3.72 13.11C3.72 13.10 3.87 13.12 4.06 13.14C4.60 13.22 5.80 13.18 6.44 13.07C7.36 12.91 8.45 12.58 9.32 12.21C9.54 12.11 9.74 12.04 9.75 12.05C9.79 12.10 8.86 12.96 8.55 13.17C7.69 13.76 6.84 14.00 5.90 13.92ZM18.42 13.02C17.04 12.82 16.00 11.89 15.90 10.77C15.80 9.59 16.92 8.55 18.05 8.78L18.16 8.80L17.93 9.04C17.54 9.44 17.39 9.91 17.50 10.33C17.82 11.48 19.41 11.67 20.46 10.68C21.05 10.12 21.34 9.44 21.34 8.57C21.34 6.10 18.67 4.51 15.79 5.26C14.97 5.47 14.36 5.78 11.91 7.23C10.57 8.02 9.70 8.47 8.79 8.84C6.40 9.82 4.06 9.89 2.43 9.05C2.08 8.87 1.66 8.59 1.63 8.52C1.62 8.49 1.63 8.48 1.66 8.49C1.76 8.56 2.53 8.76 2.99 8.84C5.22 9.24 7.42 8.83 9.49 7.64C10.26 7.20 10.97 6.70 12.05 5.83C14.38 3.96 15.79 3.34 17.68 3.34C20.68 3.35 22.82 5.41 22.92 8.39C23.00 10.89 21.23 12.97 18.97 13.03C18.72 13.03 18.47 13.03 18.42 13.02ZM4.64 12.24C3.78 12.15 2.85 11.89 2.10 11.51C1.65 11.29 1.04 10.90 1.08 10.86C1.09 10.85 1.22 10.88 1.38 10.92C3.11 11.36 5.30 11.19 7.55 10.44C8.91 9.99 9.99 9.49 12.63 8.11C15.63 6.53 17.13 6.13 18.56 6.55C19.86 6.92 20.62 8.03 20.33 9.12C20.22 9.57 19.80 10.06 19.46 10.17C19.39 10.19 19.39 10.18 19.48 9.99C19.92 9.11 19.36 8.17 18.22 7.86C17.90 7.78 17.03 7.78 16.62 7.86C15.57 8.09 14.35 8.64 11.81 10.03C8.25 11.98 6.71 12.45 4.64 12.24Z", sr = 6e4, cr = 2e3, lr = 1e4, ur = [1e3, 4e3], dr = v`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></svg>`, fr = v`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>`;
function pr(e, t) {
	let n = Math.floor(e / 60), r = e % 60;
	return n ? P(t, "overview.hm", {
		h: n,
		m: r
	}) : P(t, "overview.m", { m: r });
}
function mr(e) {
	let t = 2 * Math.PI * 26, n = Math.min(100, Math.max(0, e)) / 100;
	return v`<svg class="ring" width="68" height="68" viewBox="0 0 68 68" role="img" aria-label="${Math.round(e)}%">
    <circle cx="34" cy="34" r=${26} fill="none" stroke="var(--z-track)" stroke-width="8" />
    <circle cx="34" cy="34" r=${26} fill="none" stroke="var(--z-ok)" stroke-width="8" stroke-linecap="round"
      stroke-dasharray="${(t * n).toFixed(1)} ${t.toFixed(1)}" transform="rotate(-90 34 34)" />
    <text x="34" y="39" text-anchor="middle" font-size="15" font-weight="600" fill="var(--z-text)">${Math.round(e)}%</text>
  </svg>`;
}
function hr(e, t, n = !1, r = !1) {
	return v`<div class="stat">
    <span class="muted small">${e}</span
    ><span class="value ${n ? "muted" : ""} ${r ? "good" : ""}">${t}</span>
  </div>`;
}
var $ = class extends w {
	constructor(...e) {
		super(...e), this.narrow = !1, this.data = null, this.status = "loading", this.busy = "", this.error = null, this.planning = null, this.tab = "appliances", this.adding = !1, this.planView = { kind: "unknown" }, this.planViewAsked = 0, this.subscribing = !1, this.since = null, this.onChanged = () => {
			for (let e of ur) window.setTimeout(() => void this.resubscribe(), e);
		};
	}
	get language() {
		return ct(this.hass?.locale?.language ?? this.hass?.language);
	}
	get locale() {
		return this.hass?.locale?.language ?? this.hass?.language ?? "en";
	}
	connectedCallback() {
		super.connectedCallback(), this.addEventListener(Gn, this.onChanged), this.hass && this.subscribe();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.removeEventListener(Gn, this.onChanged), window.clearTimeout(this.retry), window.clearTimeout(this.planViewTimer), this.unsub?.(), this.unsub = void 0;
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
	async loadPlanView(e = !1) {
		if (!this.hass || this.planView.kind === "unsupported" || xn(this.data)) return;
		let t = Date.now();
		if (!e && t - this.planViewAsked < 3e4) return;
		this.planViewAsked = t;
		let n = await bn(this.hass);
		(n.kind !== "unknown" || this.planView.kind !== "ok") && (this.planView = n), window.clearTimeout(this.planViewTimer), n.kind !== "unsupported" && (this.planViewTimer = window.setTimeout(() => void this.loadPlanView(!0), 3e5));
	}
	async subscribe() {
		let e = this.hass?.connection;
		if (!(!e || this.unsub || this.subscribing)) {
			this.subscribing = !0;
			try {
				this.unsub = await e.subscribeMessage((e) => {
					this.data = e, this.status = "ok", this.since = null, this.loadPlanView();
				}, { type: "zephyr_control/subscribe" });
			} catch (e) {
				let t = Date.now();
				this.since ??= t;
				let n = t - this.since < sr;
				this.status = Je(e) === "not_loaded" && !n ? "not_loaded" : "reloading", this.retry = window.setTimeout(() => {
					this.retry = void 0, this.subscribe();
				}, n ? cr : lr);
			} finally {
				this.subscribing = !1;
			}
		}
	}
	pricesPlan(e, t) {
		let n = xn(t) ?? (this.planView.kind === "ok" ? this.planView.view : null);
		return n ? v`<zephyr-control-prices-plan
        ?dark=${!!this.hass?.themes?.darkMode}
        .view=${n}
        .uiLang=${e}
        .locale=${this.locale}
        .timeZone=${this.hass?.config?.time_zone ?? "UTC"}
        .narrow=${this.narrow}
        .devices=${Sn(t)}
      ></zephyr-control-prices-plan>` : v`<zephyr-control-timeline
      ?dark=${!!this.hass?.themes?.darkMode}
      .hass=${this.hass}
      .language=${e}
      .data=${t}
      @plan-appliance=${(e) => this.planning = e.detail.id}
    ></zephyr-control-timeline>`;
	}
	render() {
		let e = this.language, t = this.data?.link.state, n = this.data?.appliances.find((e) => e.id === this.planning);
		return v`
      <header>
        <ha-menu-button
          .hass=${this.hass}
          .narrow=${this.narrow}
        ></ha-menu-button>
        <h1>${P(e, "title")}</h1>
        <nav>
          <button
            class="tab ${this.tab === "appliances" ? "on" : ""}"
            aria-pressed=${this.tab === "appliances" ? "true" : "false"}
            @click=${() => this.tab = "appliances"}
          >
            ${P(e, "tabs.overview")}
          </button>
          ${this.data?.chargers?.length ? v`<button
                class="tab ${this.tab === "charger" ? "on" : ""}"
                aria-pressed=${this.tab === "charger" ? "true" : "false"}
                @click=${() => this.tab = "charger"}
              >
                ${P(e, "tabs.charger")}
              </button>` : x}
          <button
            class="tab ${this.tab === "settings" ? "on" : ""}"
            aria-pressed=${this.tab === "settings" ? "true" : "false"}
            @click=${() => this.tab = "settings"}
          >
            ${dr}${P(e, "tabs.settings")}
          </button>
        </nav>
        ${t === "ok" ? v`<span class="link" title=${P(e, "link.ok")}
              ><span class="dot"></span
              ><span class="link-text">${P(e, "link.ok")}</span></span
            >` : x}
      </header>
      <main>
        ${this.tab === "settings" ? v`<zephyr-control-settings
              .hass=${this.hass}
              .language=${e}
              .data=${this.data}
              .controlVersion=${this.panel?.config?.version ?? null}
              .adding=${this.adding}
              ?dark=${!!this.hass?.themes?.darkMode}
              @dialog-closed=${() => {
			this.adding && (this.adding = !1, this.tab = "appliances");
		}}
            ></zephyr-control-settings>` : this.tab === "charger" && this.data?.chargers?.length ? v`${this.data.chargers.map((t) => v`<zephyr-control-charger
                  .hass=${this.hass}
                  .language=${e}
                  .data=${this.data}
                  .charger=${t}
                  ?dark=${!!this.hass?.themes?.darkMode}
                ></zephyr-control-charger>`)}` : this.body(e)}
      </main>
      ${n ? v`<zephyr-control-plan-dialog
            .hass=${this.hass}
            .appliance=${n}
            .language=${e}
            ?dark=${!!this.hass?.themes?.darkMode}
            @closed=${() => this.planning = null}
          ></zephyr-control-plan-dialog>` : x}
    `;
	}
	body(e) {
		let t = this.data;
		if (!t) {
			let t = this.status === "not_loaded" ? P(e, "not_loaded") : this.status === "reloading" ? P(e, "reloading") : P(e, "loading");
			return v`<div class="note ${this.status === "not_loaded" ? "bad" : ""}">
        ${t}
      </div>`;
		}
		if (!t.appliances.length && !t.chargers?.length && !t.climates?.length) return this.empty(e);
		let n = t.appliances.filter((e) => !vt(e)), r = t.appliances.filter((e) => vt(e)), i = yt(t);
		return v`
      ${this.status === "reloading" ? v`<div class="note">${P(e, "reloading")}</div>` : x}
      ${t.link.state === "ok" ? x : v`<div class="note bad">${P(e, `link.${t.link.state}`)}</div>`}
      ${this.summary(e, t)}
      ${this.pricesPlan(e, t)}
      ${t.appliances.length ? v`<div class="section-head">
            <h2 class="section">${P(e, "overview.appliances")}</h2>
            ${i.length ? v`<button class="main" ?disabled=${this.busy !== ""} @click=${() => this.planTonight(i)}>
                  ${P(e, "overview.plan_tonight")}
                </button>` : x}
          </div>
          ${this.error?.id === "tonight" ? v`<div class="note bad">${P(e, "failed", { error: this.error.text })}</div>` : x}` : x}
      <div class="grid">
        ${n.map((t) => this.card(e, t))}
        ${(t.chargers ?? []).map((t) => this.chargerCard(e, t))}
        ${r.map((t) => this.quietRow(e, t))}
      </div>
      ${t.climates?.length ? v`<h2 class="section">${P(e, "climate.section")}</h2>
            <div class="grid">
              ${t.climates.map((n) => v`<zephyr-control-climate
                  .hass=${this.hass}
                  .language=${e}
                  .climate=${n}
                  .now=${t.now}
                  ?dark=${!!this.hass?.themes?.darkMode}
                ></zephyr-control-climate>`)}
            </div>` : x}
      <zephyr-control-log ?dark=${!!this.hass?.themes?.darkMode} .hass=${this.hass} .language=${e} .data=${t}></zephyr-control-log>
    `;
	}
	async planTonight(e) {
		if (!this.hass?.callWS) return;
		this.busy = "tonight", this.error = null;
		let t = [];
		for (let n of e) try {
			await this.hass.callWS({
				type: "zephyr_control/plan",
				appliance_id: n.id,
				done_by: n.done_by ?? "07:00"
			});
		} catch (e) {
			t.push(`${n.name}: ${D(e)}`);
		}
		t.length && (this.error = {
			id: "tonight",
			text: t.join("; ")
		}), this.busy = "";
	}
	summary(e, t) {
		let n = this.locale, r = Date.now(), { now: i, next: a } = bt(t), o = t.chargers?.[0], s = [], c = (e, t, n, r = !1) => v`<div class="tile">
        <span class="muted small">${e}</span>
        <span class="tile-value ${r ? "good" : ""}">${t}</span>
        ${n ? v`<span class="muted small">${n}</span>` : x}
      </div>`;
		if (i) {
			let t = gt(i.planned_finish, r);
			s.push(c(P(e, "overview.now"), i.name, t === null ? P(e, "state.running") : P(e, "overview.running_left", { time: pr(t, e) })));
		} else o?.state === "charging" ? s.push(c(P(e, "overview.now"), o.name, `${P(e, "charger.state.charging")}${o.power_w ? ", " + tt(o.power_w, n) : ""}`)) : s.push(c(P(e, "overview.now"), P(e, "overview.nothing"), P(e, "overview.nothing_runs")));
		if (a) {
			let t = j(a.planned_start ?? null, n), r = j(a.window_start, n);
			s.push(c(P(e, "overview.next"), t ? `${a.name} ${t}` : a.name, t ? a.planned_finish ? P(e, "overview.ready_at", { time: j(a.planned_finish, n) ?? "" }) : null : r ? P(e, "overview.from", { time: r }) : null));
		}
		if (o) {
			let t = o.soc == null ? P(e, `charger.state.${o.state}`) : `${Math.round(o.soc)}%`, n = it(o.ready_by) ?? o.default_ready_by ?? null;
			s.push(c(P(e, "tabs.charger"), t, n ? P(e, "charger.ready_by", { time: n }) : null));
		}
		let l = t.today?.saved_eur;
		return l == null ? t.today?.cost_eur != null && s.push(c(P(e, "overview.today"), N(t.today.cost_eur, n), null)) : s.push(c(P(e, "overview.saved_today"), N(l, n), P(e, "overview.vs_now"), !0)), v`<div class="tiles" style="--n:${s.length}">${s}</div>`;
	}
	empty(e) {
		let t = !!this.hass?.user?.is_admin;
		return v`<div class="empty">
      <svg width="72" height="72" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" fill-rule="evenodd" d=${or} />
      </svg>
      <h2>${P(e, "empty_title")}</h2>
      <p>${P(e, "empty_text")}</p>
      ${t ? v`<button
            class="main"
            @click=${() => {
			this.adding = !0, this.tab = "settings";
		}}
          >
            ${fr}${P(e, "settings.add")}
          </button>` : v`<p class="muted">${P(e, "empty_ask_admin")}</p>`}
    </div>`;
	}
	sub(e, t) {
		let n = this.locale;
		if (t.state === "running" || t.state === "starting") {
			let r = j(t.started_at, n), i = [];
			return r && i.push(P(e, "overview.started_at", { time: r })), t.done_by && i.push(P(e, "sub.done_by", { time: t.done_by }).toLowerCase()), i.length ? i.join(" · ") : null;
		}
		return t.done_by && t.state !== "done" ? P(e, "sub.done_by", { time: t.done_by }) : t.last_finished ? P(e, "sub.last_finished", { time: j(t.last_finished, n) ?? "" }) : t.done_by ? P(e, "sub.done_by", { time: t.done_by }) : null;
	}
	card(e, t) {
		let n = this.locale, r = Date.now(), i = qe(t.reason), a = t.state === "waiting" ? Ge(t.start_deadline, r) : null, o = [
			"planned",
			"waiting",
			"starting",
			"shadow"
		].includes(t.state), s = this.sub(e, t), c = ht(t, r), l = t.state === "running" ? gt(t.planned_finish, r) : null, u = t.power_w != null && t.state === "running" ? tt(t.power_w, n) : null;
		return v`
      <section class="card">
        <div class="head">
          ${k(t.kind)}
          <div class="title">
            <h3>${t.name}</h3>
            ${s ? v`<span class="muted small">${s}</span>` : x}
          </div>
          <span class="chip ${Ue(t.state)}">${P(e, `state.${t.state}`)}</span>
        </div>
        ${i && [
			"waiting",
			"failed",
			"running"
		].includes(t.state) ? v`<div class="note ${t.state === "failed" ? "bad" : "warn"}">
              ${P(e, `reason.${i}`)}${a === null ? x : v` ${P(e, "left", { minutes: a })}`}
            </div>` : x}
        ${t.mode === "shadow" ? v`<div class="muted">${P(e, "shadow")}</div>` : x}
        ${u ? v`<div class="power"><span class="big">${u}</span><span class="muted">${P(e, "charger.now")}</span></div>` : x}
        ${c === null ? this.stats(e, t, o) : v`<div class="progress">
              <div class="progress-text">
                <span>${P(e, "overview.ready_at", { time: j(t.planned_finish, n) ?? "" })}</span>
                ${l === null ? x : v`<span class="muted">${P(e, "overview.left", { time: pr(l, e) })}</span>`}
              </div>
              <div class="track"><div class="fill" style="width:${c}%"></div></div>
            </div>`}
        ${this.buttons(e, t)}
        ${this.error?.id === t.id ? v`<div class="note bad">
              ${P(e, "failed", { error: this.error.text })}
            </div>` : x}
      </section>
    `;
	}
	quietRow(e, t) {
		let n = [P(e, `state.${t.state}`).toLowerCase()];
		return t.last_finished && n.push(P(e, "sub.last_finished", { time: j(t.last_finished, this.locale) ?? "" }).toLowerCase()), v`<div class="quiet">
      ${k(t.kind, 32)}
      <span class="name">${t.name}</span>
      <span class="muted small grow">${n.join(" · ")}</span>
      ${t.mode === "control" ? v`<button @click=${() => this.act(t, "plan")}>${P(e, "button.plan")}</button>` : x}
    </div>`;
	}
	chargerCard(e, t) {
		let n = this.locale, r = it(t.ready_by) ?? t.default_ready_by ?? null, i = [P(e, `charger.mode.${t.mode}`).toLowerCase()];
		r && t.state !== "idle" && i.push(P(e, "charger.ready_by", { time: r }).toLowerCase());
		let a = t.state === "idle" ? null : tt(t.power_w, n), o = [];
		return t.soc != null && t.soc_target != null && o.push(P(e, "overview.soc_to", {
			from: Math.round(t.soc),
			to: Math.round(t.soc_target)
		})), t.remaining_kwh != null && t.state !== "idle" && o.push(P(e, "overview.still", { energy: O(t.remaining_kwh, n) ?? "" })), v`<section class="card">
      <div class="head">
        ${k("charger")}
        <div class="title">
          <h3>${t.name}</h3>
          <span class="muted small">${i.join(" · ")}</span>
        </div>
        <span class="chip ${Xe(t)}">${P(e, Ze(t))}</span>
      </div>
      ${a || t.soc != null ? v`<div class="ev">
            ${t.soc == null ? x : mr(t.soc)}
            <div class="ev-text">
              ${a ? v`<span class="big">${a}</span>` : x}
              ${o.length ? v`<span class="muted small">${o.join(" · ")}</span>` : x}
            </div>
          </div>` : x}
      <button class="link" @click=${() => this.tab = "charger"}>${P(e, "overview.to_charger")} →</button>
    </section>`;
	}
	stats(e, t, n) {
		let r = this.locale, i = [];
		if (n) {
			let n = j(t.planned_start, r);
			if (n) i.push(hr(P(e, t.state === "planned" ? "label.start" : "label.planned_start"), n));
			else {
				let n = j(t.window_start, r), a = j(t.window_end, r);
				n && a && i.push(hr(P(e, "label.window"), P(e, "label.window_value", {
					from: n,
					to: a
				})));
			}
			let a = j(t.planned_finish, r);
			a && i.push(hr(P(e, "label.finish"), a)), t.cost_eur !== null && i.push(hr(P(e, "label.cost"), N(t.cost_eur, r)));
			let o = _t(t);
			o !== null && t.state === "planned" && i.push(hr(P(e, "overview.saved"), N(o, r), !1, !0));
		}
		return i.length ? v`<div class="stats">${i}</div>` : x;
	}
	buttons(e, t) {
		let n = We(t.state);
		return n.length ? v`<div class="actions">
      ${n.map((n) => {
			let r = n === "plan" && t.state === "planned" ? P(e, "button.change") : P(e, `button.${n}`);
			return v`<button
          class=${n === "cancel" ? "quiet" : n === "plan" && t.state !== "planned" ? "main" : ""}
          ?disabled=${this.busy !== ""}
          @click=${() => this.act(t, n)}
        >
          ${r}
        </button>`;
		})}
    </div>` : x;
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
					text: D(t)
				};
			} finally {
				this.busy = "";
			}
		}
	}
	static {
		this.styles = [F, o`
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
        max-width: 1040px;
        margin: 0 auto;
        padding: 24px 16px;
        display: grid;
        grid-template-columns: minmax(0, 1fr);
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
      .tiles {
        display: grid;
        grid-template-columns: repeat(var(--n, 4), minmax(0, 1fr));
        gap: 12px;
      }
      .tile {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 12px 14px;
        display: grid;
        gap: 2px;
        min-width: 0;
      }
      .tile-value {
        font: 600 19px var(--z-font-head);
        overflow-wrap: anywhere;
      }
      .tile-value.good,
      .value.good {
        color: var(--z-good-text);
      }
      .section-head {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px 12px;
      }
      h2.section {
        flex: 1;
        margin: 0;
        font-size: 17px;
        font-weight: 600;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        align-items: start;
      }
      .card h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
      }
      .quiet {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 10px 16px;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px 12px;
      }
      .quiet .name {
        font-weight: 600;
      }
      .grow {
        flex: 1;
        min-width: 120px;
      }
      .power {
        display: flex;
        align-items: baseline;
        gap: 8px;
      }
      .big {
        font: 600 26px var(--z-font-head);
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
      .progress .track {
        height: 8px;
        border-radius: 4px;
        background: var(--z-track);
      }
      .progress .fill {
        height: 8px;
        border-radius: 4px;
        background: var(--z-ok);
      }
      .ev {
        display: flex;
        align-items: center;
        gap: 16px;
      }
      .ev-text {
        display: grid;
        gap: 2px;
      }
      .ev .big {
        font-size: 22px;
      }
      button.link {
        justify-self: start;
        min-height: 32px;
        padding: 0;
        border: 0;
        background: none;
        color: var(--z-accent);
        font-size: 14px;
      }
      @media (max-width: 600px) {
        .tiles {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .grid {
          grid-template-columns: minmax(0, 1fr);
        }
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
I([T({ attribute: !1 })], $.prototype, "hass", void 0), I([T({ type: Boolean })], $.prototype, "narrow", void 0), I([T({ attribute: !1 })], $.prototype, "panel", void 0), I([E()], $.prototype, "data", void 0), I([E()], $.prototype, "status", void 0), I([E()], $.prototype, "busy", void 0), I([E()], $.prototype, "error", void 0), I([E()], $.prototype, "planning", void 0), I([E()], $.prototype, "tab", void 0), I([E()], $.prototype, "adding", void 0), I([E()], $.prototype, "planView", void 0), $ = I([A("zephyr-control-panel")], $);
export { ur as RESUBSCRIBE_AFTER_MS, $ as ZephyrControlPanel };
