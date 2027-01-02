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
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: f, getOwnPropertySymbols: p, getPrototypeOf: m } = Object, h = globalThis, g = h.trustedTypes, _ = g ? g.emptyScript : "", ee = h.reactiveElementPolyfillSupport, te = (e, t) => e, ne = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? _ : null;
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
	converter: ne,
	reflect: !1,
	useDefault: !1,
	hasChanged: re
};
Symbol.metadata ??= Symbol("metadata"), h.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var ae = class extends HTMLElement {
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
		if (this.hasOwnProperty(te("elementProperties"))) return;
		let e = m(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(te("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(te("properties"))) {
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
			let i = (n.converter?.toAttribute === void 0 ? ne : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? ne : e.converter;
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
ae.elementStyles = [], ae.shadowRootOptions = { mode: "open" }, ae[te("elementProperties")] = /* @__PURE__ */ new Map(), ae[te("finalized")] = /* @__PURE__ */ new Map(), ee?.({ ReactiveElement: ae }), (h.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/lit-html/lit-html.js
var oe = globalThis, se = (e) => e, ce = oe.trustedTypes, le = ce ? ce.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, ue = "$lit$", v = `lit$${Math.random().toFixed(9).slice(2)}$`, de = "?" + v, fe = `<${de}>`, pe = document, me = () => pe.createComment(""), he = (e) => e === null || typeof e != "object" && typeof e != "function", ge = Array.isArray, _e = (e) => ge(e) || typeof e?.[Symbol.iterator] == "function", ve = "[ 	\n\f\r]", ye = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, be = /-->/g, xe = />/g, Se = RegExp(`>|${ve}(?:([^\\s"'>=/]+)(${ve}*=${ve}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), Ce = /'/g, we = /"/g, Te = /^(?:script|style|textarea|title)$/i, Ee = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), y = Ee(1), b = Ee(2), De = Symbol.for("lit-noChange"), x = Symbol.for("lit-nothing"), Oe = /* @__PURE__ */ new WeakMap(), ke = pe.createTreeWalker(pe, 129);
function Ae(e, t) {
	if (!ge(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return le === void 0 ? t : le.createHTML(t);
}
var je = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = ye;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === ye ? c[1] === "!--" ? o = be : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = Se) : (Te.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = Se) : o = xe : o === Se ? c[0] === ">" ? (o = i ?? ye, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? Se : c[3] === "\"" ? we : Ce) : o === we || o === Ce ? o = Se : o === be || o === xe ? o = ye : (o = Se, i = void 0);
		let d = o === Se && e[t + 1].startsWith("/>") ? " " : "";
		a += o === ye ? n + fe : l >= 0 ? (r.push(s), n.slice(0, l) + ue + n.slice(l) + v + d) : n + v + (l === -2 ? t : d);
	}
	return [Ae(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, Me = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = je(t, n);
		if (this.el = e.createElement(l, r), ke.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = ke.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(ue)) {
					let t = u[o++], n = i.getAttribute(e).split(v), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? Le : r[1] === "?" ? Re : r[1] === "@" ? ze : Ie
					}), i.removeAttribute(e);
				} else e.startsWith(v) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (Te.test(i.tagName)) {
					let e = i.textContent.split(v), t = e.length - 1;
					if (t > 0) {
						i.textContent = ce ? ce.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], me()), ke.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], me());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === de) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(v, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += v.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = pe.createElement("template");
		return n.innerHTML = e, n;
	}
};
function Ne(e, t, n = e, r) {
	if (t === De) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = he(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = Ne(e, i._$AS(e, t.values), i, r)), t;
}
var Pe = class {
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
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? pe).importNode(t, !0);
		ke.currentNode = r;
		let i = ke.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new Fe(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new Be(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = ke.nextNode(), a++);
		}
		return ke.currentNode = pe, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, Fe = class e {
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
		e = Ne(this, e, t), he(e) ? e === x || e == null || e === "" ? (this._$AH !== x && this._$AR(), this._$AH = x) : e !== this._$AH && e !== De && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? _e(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== x && he(this._$AH) ? this._$AA.nextSibling.data = e : this.T(pe.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = Me.createElement(Ae(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new Pe(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = Oe.get(e.strings);
		return t === void 0 && Oe.set(e.strings, t = new Me(e)), t;
	}
	k(t) {
		ge(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(me()), this.O(me()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = se(e).nextSibling;
			se(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, Ie = class {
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
		if (i === void 0) e = Ne(this, e, t, 0), a = !he(e) || e !== this._$AH && e !== De, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = Ne(this, r[n + o], t, o), s === De && (s = this._$AH[o]), a ||= !he(s) || s !== this._$AH[o], s === x ? e = x : e !== x && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === x ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, Le = class extends Ie {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === x ? void 0 : e;
	}
}, Re = class extends Ie {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== x);
	}
}, ze = class extends Ie {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = Ne(this, e, t, 0) ?? x) === De) return;
		let n = this._$AH, r = e === x && n !== x || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== x && (n === x || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, Be = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		Ne(this, e);
	}
};
(0, oe.litHtmlPolyfillSupport)?.(Me, Fe), (oe.litHtmlVersions ??= []).push("3.3.3");
var Ve = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new Fe(t.insertBefore(me(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, He = globalThis, S = class extends ae {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Ve(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return De;
	}
};
S._$litElement$ = !0, S.finalized = !0, He.litElementHydrateSupport?.({ LitElement: S }), (0, He.litElementPolyfillSupport)?.({ LitElement: S }), (He.litElementVersions ??= []).push("4.2.2");
// node_modules/@lit/reactive-element/decorators/property.js
var Ue = {
	attribute: !0,
	type: String,
	converter: ne,
	reflect: !1,
	hasChanged: re
}, We = (e = Ue, t, n) => {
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
function C(e) {
	return (t, n) => typeof n == "object" ? We(e, t, n) : ((e, t, n) => {
		let r = t.hasOwnProperty(n);
		return t.constructor.createProperty(n, e), r ? Object.getOwnPropertyDescriptor(t, n) : void 0;
	})(e, t, n);
}
// node_modules/@lit/reactive-element/decorators/state.js
function w(e) {
	return C({
		...e,
		state: !0,
		attribute: !1
	});
}
// src/api.ts
function Ge(e) {
	return e && typeof e == "object" && "code" in e ? String(e.code) : null;
}
function T(e) {
	return e && typeof e == "object" && "message" in e ? String(e.message) : String(e);
}
// src/charger-rules.ts
var Ke = [
	"plan",
	"now",
	"solar",
	"off"
];
function qe(e) {
	if (e.shadow && e.control !== "external" || e.reason === "automation_not_following") return "warn";
	if (e.control === "external" || e.reason === "full_or_absent" || e.reason === "no_surplus") return "neutral";
	switch (e.state) {
		case "charging":
		case "done": return e.mode === "solar" && e.state === "charging" ? "info" : "good";
		case "connected": return "info";
		case "blocked": return "bad";
		default: return "neutral";
	}
}
function Je(e) {
	return e.control === "external" ? "charger.state.external" : e.shadow ? "charger.state.shadow" : e.reason === "automation_not_following" ? "charger.state.not_following" : e.reason === "full_or_absent" ? "charger.state.full_or_absent" : e.reason === "no_surplus" ? "charger.state.wait_sun" : e.mode === "solar" && (e.state === "charging" || e.state === "connected") ? "charger.state.solar" : `charger.state.${e.state}`;
}
var Ye = {
	grid_limit: "warn",
	no_headroom: "warn",
	other_captain: "warn",
	charger_smart_mode: "info",
	evcc_found: "info",
	plan_failed: "bad",
	no_surplus: "info",
	automation_not_following: "warn",
	full_or_absent: "info"
};
function Xe(e, t = []) {
	let n = [], r = e.reason?.split(":")[0].trim();
	return r === "grid_limit" && t.some((t) => t.id !== e.id && t.state === "charging") ? n.push({
		key: "charger.reason.grid_limit_other",
		tone: "warn"
	}) : r && r in Ye && n.push({
		key: `charger.reason.${r}`,
		tone: Ye[r]
	}), e.continuous && e.state !== "idle" && n.push({
		key: "charger.continuous",
		tone: "info"
	}), e.reachable === !1 && e.state !== "idle" && e.mode === "plan" && n.push({
		key: "charger.unreachable",
		tone: "bad"
	}), n;
}
function Ze(e) {
	if (e.charged_kwh === null || e.remaining_kwh === null) return null;
	let t = e.charged_kwh + e.remaining_kwh;
	return t <= 0 ? e.charged_kwh > 0 ? 100 : null : Math.round(100 * e.charged_kwh / t);
}
function E(e, t) {
	return e == null ? null : `${new Intl.NumberFormat(t, {
		minimumFractionDigits: 1,
		maximumFractionDigits: 1
	}).format(e / 1e3)} kW`;
}
function D(e, t) {
	return e == null ? null : `${new Intl.NumberFormat(t, { maximumFractionDigits: 1 }).format(e)} kWh`;
}
function Qe(e, t, n) {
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
function $e(e, t, n) {
	if (!n) return null;
	let r = Date.parse(e), i = Date.parse(t), a = Date.parse(n);
	return [
		r,
		i,
		a
	].some(Number.isNaN) || a < r || a > i ? null : (a - r) / (i - r);
}
function O(e) {
	if (!e) return null;
	let t = new Date(e);
	return Number.isNaN(t.getTime()) ? null : `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
}
function et(e) {
	let t = [];
	for (let n of [...e].sort((e, t) => e.start.localeCompare(t.start))) {
		let e = t[t.length - 1];
		e && Date.parse(n.start) <= Date.parse(e.end) ? Date.parse(n.end) > Date.parse(e.end) && (e.end = n.end) : t.push({
			start: n.start,
			end: n.end
		});
	}
	return t;
}
function tt(e, t) {
	if (!e.length) return null;
	let n = e.map((e) => `${O(e.start)} – ${O(e.end)}`);
	return n.length === 1 ? n[0] : `${n.slice(0, -1).join(", ")} ${t} ${n[n.length - 1]}`;
}
function nt(e) {
	return e.car?.name ?? e.name;
}
function rt(e) {
	return e.control !== "automation" || !e.request ? null : e.request === "charge" ? {
		key: "charger.request.charge",
		current: e.target_current ?? null,
		phases: e.target_phases ?? null
	} : {
		key: `charger.request.${e.request}`,
		current: null,
		phases: null
	};
}
// src/shadow.ts
async function it(e, t) {
	await e.callWS({
		type: "zephyr_control/shadow",
		shadow: t
	});
}
function at(e, t) {
	return y`<div class="would"><b>${e}</b>${t}</div>`;
}
var ot = o`
  .would {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 8px;
    align-items: baseline;
    padding: 8px 12px;
    border-radius: 10px;
    border: 1px dashed var(--z-warn-text);
    color: var(--z-warn-text);
    font-size: 14px;
  }
`;
// src/define.ts
function k(e) {
	return (t) => (customElements.get(e) || customElements.define(e, t), t);
}
// src/format.ts
function st(e) {
	return e.toLowerCase().startsWith("en") ? {} : { hourCycle: "h23" };
}
function A(e, t, n = Date.now()) {
	if (!e) return null;
	let r = new Date(e);
	if (Number.isNaN(r.getTime())) return null;
	let i = r.toDateString() === new Date(n).toDateString();
	return new Intl.DateTimeFormat(t, {
		...i ? {} : { weekday: "short" },
		hour: "2-digit",
		minute: "2-digit",
		...st(t)
	}).format(r);
}
function ct(e, t) {
	return new Intl.DateTimeFormat(t, {
		hour: "2-digit",
		minute: "2-digit",
		...st(t)
	}).format(new Date(e));
}
function lt(e, t, n) {
	return new Intl.NumberFormat(t, {
		minimumFractionDigits: n,
		maximumFractionDigits: n
	}).format(e);
}
function j(e, t) {
	let n = new Intl.NumberFormat(t, {
		style: "currency",
		currency: "EUR",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	}).format(Math.abs(e));
	return e < 0 ? "−" + n : n;
}
// src/i18n.ts
var ut = {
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
		test_off: "Testmodus, uit",
		panel_stale: "Het paneel in deze browser is niet het paneel van Zephyr Control {version} (build {panel}, verwacht {disk}). Wat je ziet kan niet kloppen. Herlaad de pagina (Ctrl+F5); helpt dat niet, herstart dan Home Assistant.",
		reload_page: "Herladen",
		reloading: "Zephyr Control wordt opnieuw geladen…",
		not_loaded: "Zephyr Control is niet geladen. Kijk bij Instellingen → Apparaten en diensten.",
		state: {
			idle: "Niets gepland",
			planned: "Gepland",
			waiting: "Wacht tot hij gereed is",
			starting: "Start",
			running: "Draait",
			done: "Klaar",
			failed: "Mislukt",
			shadow: "Zou nu starten (alleen plannen)"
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
		shadow: "Alleen plannen: ZEPHYR plant, Control start niets.",
		left: "Nog {minutes} min, daarna wordt de start overgeslagen.",
		reason: {
			remote_start_off: "Op afstand starten staat uit. Zet het aan op het apparaat; Control start hem dan meteen.",
			door_open: "De deur staat open. Doe hem dicht; Control start hem dan meteen.",
			unavailable: "Het apparaat is niet bereikbaar.",
			start_unavailable: "Het apparaat kan nu niet op afstand gestart worden.",
			start_refused: "Het apparaat weigerde de start.",
			unconfirmed: "Gestart, maar Control zag nog geen vermogen of status.",
			not_ready: "Het apparaat was niet op tijd gereed om te starten.",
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
			done_by_hint: "Leeg: de eigen instelling van het apparaat",
			clear_plan: "Plan wissen"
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
			shadow: "Alleen plannen",
			ready_by: "klaar om {time}",
			link: "Verbinding met ZEPHYR",
			link_state: "Stand",
			link_ok: "Verbonden",
			zephyr: "ZEPHYR",
			control: "Zephyr Control",
			admin_only: "Alleen een beheerder kan apparaten toevoegen of wijzigen.",
			what: "Wat voeg je toe?",
			group: {
				appliance: "Witgoed",
				charger: "Laadpunten",
				climate: "Verwarmen en koelen",
				car: "Auto's"
			},
			kind: {
				appliance: "Witgoed",
				charger: "Laadpaal",
				climate: "Verwarmen of koelen",
				car: "Auto"
			},
			kind_hint: {
				appliance: "wasmachine, droger, vaatwasser",
				charger: "ook EVCC of de app van de auto",
				climate: "airco, warmtepomp, boiler",
				car: "accu en laadvermogen, voor de laadpaal"
			},
			charges_with: "laadt met {power}",
			steered_by_evcc: "EVCC stuurt zelf",
			steered_by_control: "Control stuurt via EVCC"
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
			week: "Klaar om (weekschema)",
			day: {
				0: "ma",
				1: "di",
				2: "wo",
				3: "do",
				4: "vr",
				5: "za",
				6: "zo"
			},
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
				mode: "Alleen plannen: ZEPHYR plant en je ziet wat het oplevert; Control schakelt niets."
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
					generic: "Anders",
					electrolux: "Electrolux / AEG",
					homeconnect_ws: "Home Connect Local",
					miele_lan: "Miele@LAN",
					lg_thinq: "LG ThinQ"
				},
				mode: {
					control: "Sturen",
					shadow: "Alleen plannen"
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
			},
			step_n: "Stap {n}",
			stopped: "Gestopt: {reason}",
			close: "Sluiten"
		},
		charger: {
			state: {
				idle: "Geen auto",
				connected: "Auto aangesloten",
				charging: "Laadt",
				done: "Klaar",
				blocked: "Geblokkeerd",
				solar: "Alleen zon",
				external: "Via de app",
				full_or_absent: "Vol of geen auto",
				wait_sun: "Wacht op zon",
				shadow: "Alleen plannen",
				not_following: "Volgt niet"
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
			ready_on: "Klaar op {date} om {time}",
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
				plan_failed: "ZEPHYR kon geen plan maken. Control probeert het opnieuw.",
				no_surplus: "Wacht op zon: er is nu te weinig zon over. Control start na 1 minuut genoeg zon.",
				full_or_absent: "De auto nam 5 minuten geen stroom: vol of geen auto. Deze sessie is klaar.",
				grid_limit_other: "Even minder: de netruimte gaat nu naar het andere laadpunt en het huis. Control gaat verder zodra er ruimte is.",
				automation_not_following: "De laadpaal volgt je automation niet: Control vraagt om te laden, maar er gaat geen stroom naar de auto. Kijk of je automation aan staat."
			},
			continuous: "De auto laadt na een pauze niet vanzelf verder. Control plant daarom zonder pauzes.",
			unreachable: "Niet op tijd vol: {goal} past niet vóór {time}. Control laadt zoveel mogelijk.",
			dialog: {
				title: "Laden aanpassen",
				ready_by: "Klaar om",
				ready_date: "Datum",
				goal_kwh: "Erbij",
				goal_soc: "Laden tot",
				not_before: "Niet laden vóór",
				not_before_day: "Vanaf welke dag",
				today: "Vandaag ({date})",
				tomorrow: "Morgen ({date})",
				not_before_empty: "Leeg: Control laadt meteen vanaf inpluggen.",
				not_before_window: "Control laadt alleen tussen {from} en {until}.",
				not_before_late: "Niet laden vóór moet vóór Klaar om liggen.",
				title_next: "Volgende keer inpluggen",
				next_info: "Er is nog geen auto ingeplugd. Control onthoudt dit en gebruikt het bij het inpluggen, daarna weer zoals in de instellingen. Plug je pas na de starttijd in, dan laadt Control meteen, tot Klaar om.",
				current: "Laadstroom",
				current_auto: "Automatisch ({min}–{max} A)",
				current_fixed: "Vast",
				current_info: "Vast: ZEPHYR plant met {a} A × {phases} fasen ≈ {kw} en Control houdt de stroom vast. Dreigt het net te vol te raken, dan gaat Control toch omlaag. {when}; daarna weer zoals in de instellingen.",
				when_session: "Alleen voor deze sessie",
				when_next: "Alleen voor de volgende sessie",
				clear_next: "Wissen",
				replan: "ZEPHYR rekent het plan opnieuw uit na opslaan.",
				date_once: "Een andere datum geldt alleen voor deze sessie; de volgende krijgt weer het tijdstip uit de instellingen.",
				cancel: "Annuleren",
				save: "Opslaan"
			},
			by_switch: "schakelaar",
			one_phase: "1 fase ({line})",
			app_steers: "de app van {car} stuurt",
			the_car: "de auto",
			and: "en",
			charges: "Laadt",
			charging: "Laadt",
			solar_over: "Zon over",
			assumed_hint: "Er staat altijd een auto aan: Control plant elke dag een sessie, klaar om {time}.",
			cloud: "Werkt via de cloud: reageert traag op het net.",
			car: "Auto",
			other_car: "Andere auto",
			app_charges: "De app laadt",
			no_app_window: "Nog geen venster van de app bekend.",
			advice: "Advies van ZEPHYR",
			advice_good: "Het app-venster is goed",
			advice_set: "Zet in de app van {app}: {from} – {to}",
			advice_good_sub: "goedkoper kan niet vóór {time}",
			advice_sub: "scheelt {saving} · {energy} voor {cost}",
			power: "Vermogen",
			assumed: "(aangenomen)",
			measured: "gemeten ± {power}",
			accept: "Overnemen",
			external_note: "Control stuurt dit laadpunt niet: het telt mee in het plan en de netruimte.",
			legend_app: "Venster van de app",
			legend_advice: "Advies voor de app",
			sun: "Zon",
			follows_solar: "De laadpaal volgt zelf de zon",
			request: {
				label: "Control vraagt",
				charge: "laden",
				solar: "zon",
				off: "niets",
				one_phase: "1 fase",
				phases: "{n} fasen",
				note: "Control vraagt; jouw automation schakelt. Control schrijft zelf niets naar de laadpaal."
			},
			by_automation: "via je eigen automation",
			row: {
				charges: "laadt {time}",
				from: "vanaf {time}",
				next: "Volgende keer: {parts}",
				ready_short: "klaar om {time}",
				amps: "{a} A",
				week_later: "vertrek {time}, plant mee",
				kept_on: "vol, laden blijft aan",
				charging_now: "laadt nu {power}",
				app_charges: "app laadt {time}",
				mode: {
					plan: "Plan",
					now: "Nu",
					solar: "Zon",
					off: "Uit"
				}
			},
			via_evcc: "via EVCC (Control stuurt)"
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
				normal: "normaal",
				avoid: "uit: stroom duur",
				own_plan: "plan van EVCC of de app"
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
			auto_planned: "{name} zelf gepland",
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
				shadow: "Alleen plannen",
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
				shadow: "Alleen plannen",
				planned: "Gepland",
				wait_sun: "Wacht op zon",
				idle: "Niets gepland",
				avoiding: "Uit: stroom duur",
				left_off: "Staat nog uit",
				assumed_state: "Infrarood",
				boost_limit: "Genoeg geboost",
				lowering: "Omlaag: stroom duur"
			},
			note: {
				kept_changing: "3× door iets anders aangepast, waarschijnlijk een schema of automatisering. Control zet zijn eigen deel terug en wacht tot morgen.",
				set_back: "Door jou teruggezet: vandaag geen boost meer. Kies een stand om weer te boosten.",
				blocked: "Door jou aangepast. Control wacht tot morgen en laat jouw wijziging staan.",
				other_state_sg: "Staat in een andere stand ({n}, {state}) — Control doet niets tot hij weer op normaal staat.",
				other_state_switch: "Al aangezet door een ander — Control doet niets.",
				other_captain: "Iemand anders stuurt dit apparaat. Kies een stand om het over te nemen.",
				device_off_airco: "De airco staat uit. Control boost alleen als hij aan staat op verwarmen of koelen, en zet hem nooit zelf aan.",
				device_off: "Staat uit. Control boost alleen als hij aan staat, en zet hem nooit zelf aan.",
				waiting_device: "Wacht tot het apparaat zijn instellingen laat zien. Na een boost zet Control de oude terug zodra dat kan.",
				at_limit: "Al op de grens ({limit}): Control boost nu niet verder.",
				grid_limit: "Even niet: het net zit vol.",
				no_zephyr: "Geen verbinding met ZEPHYR: geen boost.",
				solar: "Alleen zon: Control boost zodra er zon over is.",
				avoiding: "Control heeft de airco uitgezet: de stroom is nu duur. Het dure moment duurt tot {until}. Control zet hem daarna niet zelf weer aan.",
				left_off: "De airco staat sinds {since} uit. Het dure moment is voorbij: zet hem weer aan als je het warm wilt.",
				no_zephyr_avoid: "Op dure momenten uit werkt pas als ZEPHYR de dure momenten kan kiezen (nieuwere versie).",
				too_cold: "Niet uit vandaag: de kamer is onder {min}.",
				assumed_state: "Deze airco wordt met infrarood bediend. Home Assistant weet dan niet zeker of hij aan staat of wat hij doet, dus Control stuurt hem niet.",
				water_cold: "Water onder {water_min}: verwarmt nu, ook buiten een blok.",
				boost_limit: "Vandaag al genoeg geboost: het maximum per dag ({max_boosts}) is bereikt. Morgen weer.",
				lowering: "Omlaag tot {until}: {to} (was {from}), de stroom is nu duur. Daarna zet Control {from} terug.",
				too_warm: "Niet uit vandaag: de kamer is boven {max}."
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
			next: "Volgende",
			room_now: "Kamer nu",
			was: "was {before}",
			turn_on: "Weer aanzetten",
			turn_on_as: "Weer aanzetten · {before}",
			turn_on_you: "Dit doe jij, niet Control: zoals in de app van de airco.",
			avoid: "Op dure momenten uit",
			avoid_block: "hooguit {min} min aaneen",
			avoid_day: "{hours} uur per dag",
			avoid_min: "niet onder {temp}",
			avoid_max: "niet boven {temp}",
			off_blocks: "Uit-blokken",
			saves: "Scheelt",
			assumed_hint: "Geen bediening hier. Wil je hem toch laten meedoen: gebruik een airco met een eigen integratie (wifi of cloud).",
			boosts: "Boosts",
			boosts_of: "{n} van {max} vandaag",
			until: "tot {time}",
			curve: "Stooklijn",
			curve_boost_max: "boost, hooguit {max}",
			avoid_off: "Op dure momenten uitzetten",
			avoid_lower: "Op dure momenten {deg} °C omlaag",
			avoid_raise: "Op dure momenten {deg} °C omhoog"
		},
		shadow_mode: {
			title: "Alles alleen plannen",
			on: "Alles alleen plannen staat aan",
			explain: "Control plant alles bij ZEPHYR en laat het hier zien, maar schakelt niets: geen apparaat, laadpaal of airco.",
			turn_off: "Uitzetten",
			switch: "Voor alle apparaten: plannen en tonen, niets schakelen",
			switch_hint: "Om te zien wat Control zou doen, voordat het echt mag schakelen. Blijft aan na een herstart.",
			would: "Zou nu:",
			would_later: "Zou:",
			would_start: "starten om {time}",
			would_charge: "laden met {power}",
			would_charge_window: "Zou laden",
			would_boost: "boosten tot {time}",
			would_boost_to: "boosten naar {temp} tot {time}",
			would_boost_at: "boosten om {time}",
			would_off: "uitzetten tot {time} (stroom duur)",
			would_off_at: "uitzetten {from} – {to}",
			external: "Alleen plannen verandert hier niets: Control stuurt dit laadpunt toch niet."
		},
		evcc: {
			state: {
				unreachable: "Niet bereikbaar",
				two_controllers: "Twee regelaars",
				charging: "Laadt",
				charging_solar: "Laadt op zon",
				no_car: "Geen auto",
				off: "Uit",
				planned: "Gepland",
				solar: "Wacht op zon",
				now: "Laadt nu",
				idle: "Niets gepland"
			},
			mode: {
				off: "Uit",
				now: "Nu",
				minpv: "Min+PV",
				pv: "PV"
			},
			mode_is: "stand: {mode}",
			steers_itself: "stuurt zelf",
			car_connected: "auto aangesloten",
			no_answer: "EVCC antwoordt niet",
			charges: "EVCC laadt",
			charges_short: "EVCC laadt {plan}",
			now_word: "nu",
			power_now: "Vermogen nu",
			ready: "Klaar om",
			saved: "Bespaard",
			no_car: "Geen auto aangesloten.",
			not_steered: "Wil je dat Control EVCC volgens ZEPHYR's plan stuurt? Kies bij Instellingen → Wijzigen van dit laadpunt: Wie stuurt = Control.",
			note: {
				unreachable: "EVCC is niet bereikbaar. ZEPHYR rekent zonder het plan van EVCC tot hij terug is.",
				loadpoint_not_found: "EVCC antwoordt, maar dit laadpunt bestaat daar niet (meer). Kijk bij Wijzigen welk laadpunt is gekozen.",
				battery_control: "EVCC regelt ook de thuisaccu. Dan sturen ZEPHYR en EVCC allebei de accu: zet in EVCC 'accu beïnvloeden' uit.",
				solar: "EVCC laadt op zon. ZEPHYR ziet het laden live, maar niet vooraf.",
				no_fixed_blocks: "Deze ZEPHYR kan het plan van EVCC nog niet meenemen (nieuwere versie nodig).",
				grid_limit: "Boven de netgrens van {from} tot {to}."
			}
		},
		found: {
			title: "Gevonden in ZEPHYR",
			count: "{n} nog niet in Control",
			explain: "Deze apparaten staan in ZEPHYR, maar nog niet hier. Overnemen zet ze in Control op Alleen plannen: je ziet eerst wat Control zou doen.",
			brand: "{brand} gevonden: Control kan hem starten",
			plug: "Slimme stekker gevonden: Control kan hem aanzetten",
			reason: {
				no_brand_or_plug: "Geen merk of slimme stekker gevonden. Kies zelf hoe Control hem start.",
				no_entities: "ZEPHYR geeft nog niet door hoe hij gemeten wordt (nieuwere ZEPHYR nodig). Kies zelf hoe Control hem start.",
				removed_before: "Eerder uit Control verwijderd."
			},
			take: "Overnemen",
			taking: "Bezig…",
			take_all: "Alles overnemen ({n})",
			add_self: "Zelf toevoegen…",
			other: "Overige apparaten in ZEPHYR ({n})",
			other_hint: "Die kan Control meestal niet starten (een koelkast, een pc). Wil je er toch een laten sturen, voeg hem dan zelf toe."
		},
		ready: {
			title: "Witgoed",
			proposal: "Voorstel van ZEPHYR: {plan}",
			asking: "Voorstel van ZEPHYR wordt opgehaald…",
			no_proposal_why: "Geen voorstel van ZEPHYR: {why}",
			start_unavailable: "Control kan dit apparaat nu niet starten: de startknop is onbeschikbaar. Staat starten op afstand uit op het apparaat?",
			no_proposal: "Geen voorstel van ZEPHYR",
			other: "Anders…",
			plan_at: "Plannen om {time}",
			all: "Alles volgens voorstel",
			all_cost: "Alles volgens voorstel ({cost})",
			plan_only: "alleen plannen",
			saves: "scheelt {value}",
			ready_by: "klaar om {time}",
			change: "Wijzigen…"
		},
		climate_rows: {
			title: "Regels voor {name}",
			rules: "Regels…",
			winter: "Winter · oktober – maart",
			summer: "Zomer · april – september",
			plan: "Plannen (in Instellingen)",
			plan_sub: "Volgens plan of Alleen plannen stel je in bij Instellingen, bij de airco. Zonder plan staan er geen knoppen op de kaart.",
			off_at: "Uit om",
			off_at_sub: "elke dag · staat hij al uit, dan gebeurt er niets",
			off_at_short: "uit om {time}",
			dear: "Uit als stroom duur is",
			dear_sub: "rood in de grafiek · niet onder {min} · alleen in de winter",
			dear_short: "uit bij duur",
			dear_short_at: "uit bij duur ({span})",
			solar: "Alleen op zon",
			solar_sub: "koelt of verwarmt extra met zon-overschot",
			solar_short: "alleen op zon",
			no_rules: "geen regels",
			on_until: "Aan tot {time}",
			close: "Sluiten",
			save: "Opslaan",
			plan_label: "Plannen",
			plan_none: "Geen"
		},
		diag: {
			title: "Hulp bij een probleem",
			text: "Doet een apparaat niet wat je verwacht? Download de diagnose en stuur hem mee met je melding. Er staan geen namen, entiteiten, serienummers of adressen in.",
			button: "Diagnose downloaden",
			done: "Gedownload: {file}"
		},
		charging: { title: "Laden" },
		unusable: {
			chip: "Instellingen niet bruikbaar",
			fix: "Wijzigen…",
			settings: "Instellingen niet bruikbaar: {why}",
			other: "Control kan deze instellingen niet gebruiken. Open Wijzigen om te zien wat er ontbreekt.",
			error: {
				charger_entities_required: "De schakelaar ontbreekt, of auto verbonden / er is altijd een auto.",
				connected_states_required: "Er is geen toestand gekozen die auto verbonden betekent.",
				select_options_required: "Het is niet gekozen welke standen van de select uit en laden betekenen.",
				stop_required: "De knop of het script om te stoppen ontbreekt.",
				phase_options_required: "Het is niet gekozen welke opties één en drie fasen betekenen.",
				power_entity_required: "De vermogenssensor van de laadpaal ontbreekt.",
				current_range: "De minimum- en maximumstroom kloppen niet (6–63 A).",
				phases_1_or_3: "Het aantal fasen moet 1 of 3 zijn.",
				battery_required: "Bij een accustand-sensor ontbreekt de accugrootte.",
				evcc_url_required: "Het adres van EVCC ontbreekt.",
				unknown_adapter: "Het soort laadpaal is onbekend."
			}
		},
		display: {
			title: "Weergave",
			language: "Taal",
			lang_auto: "Automatisch",
			lang_nl: "Nederlands",
			lang_en: "English",
			language_help: "Automatisch volgt de taal van je Home Assistant-profiel. Geldt alleen voor deze browser; teksten van Home Assistant zelf volgen altijd je profiel.",
			theme: "Thema",
			theme_auto: "Automatisch",
			theme_light: "Licht",
			theme_dark: "Donker",
			theme_help: "Automatisch volgt Home Assistant. Licht of Donker geldt alleen voor deze browser."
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
		test_off: "Test mode, off",
		panel_stale: "The panel in this browser is not the panel of Zephyr Control {version} (build {panel}, expected {disk}). What you see may be wrong. Reload the page (Ctrl+F5); if that does not help, restart Home Assistant.",
		reload_page: "Reload",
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
			shadow: "Would start now (plan only)"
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
		shadow: "Plan only: ZEPHYR plans, Control starts nothing.",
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
			done_by_hint: "Empty: the appliance's own setting",
			clear_plan: "Clear plan"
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
			shadow: "Plan only",
			ready_by: "ready by {time}",
			link: "Connection with ZEPHYR",
			link_state: "State",
			link_ok: "Connected",
			zephyr: "ZEPHYR",
			control: "Zephyr Control",
			admin_only: "Only an administrator can add or change appliances.",
			what: "What do you add?",
			group: {
				appliance: "Appliances",
				charger: "Charge points",
				climate: "Heating and cooling",
				car: "Cars"
			},
			kind: {
				appliance: "Appliance",
				charger: "Charger",
				climate: "Heating or cooling",
				car: "Car"
			},
			kind_hint: {
				appliance: "washer, dryer, dishwasher",
				charger: "also EVCC or the car's app",
				climate: "air conditioner, heat pump, boiler",
				car: "battery and charging power, for the charger"
			},
			charges_with: "charges at {power}",
			steered_by_evcc: "EVCC steers itself",
			steered_by_control: "Control steers via EVCC"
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
			week: "Ready by (week)",
			day: {
				0: "Mon",
				1: "Tue",
				2: "Wed",
				3: "Thu",
				4: "Fri",
				5: "Sat",
				6: "Sun"
			},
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
				mode: "Plan only: ZEPHYR plans and you see what it saves; Control switches nothing."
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
					generic: "Other",
					electrolux: "Electrolux / AEG",
					homeconnect_ws: "Home Connect Local",
					miele_lan: "Miele@LAN",
					lg_thinq: "LG ThinQ"
				},
				mode: {
					control: "Control",
					shadow: "Plan only"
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
			},
			step_n: "Step {n}",
			stopped: "Stopped: {reason}",
			close: "Close"
		},
		charger: {
			state: {
				idle: "No car",
				connected: "Car connected",
				charging: "Charging",
				done: "Done",
				blocked: "Blocked",
				solar: "Solar only",
				external: "Via the app",
				full_or_absent: "Full or no car",
				wait_sun: "Waiting for sun",
				shadow: "Plan only",
				not_following: "Not following"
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
			ready_on: "Ready by {date}, {time}",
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
				plan_failed: "ZEPHYR could not make a plan. Control tries again.",
				no_surplus: "Waiting for sun: there is too little solar to spare now. Control starts after 1 minute of enough sun.",
				full_or_absent: "The car took no power for 5 minutes: full or no car. This session is done.",
				grid_limit_other: "Slower for now: the grid room goes to the other charger and the house. Control continues as soon as there is room.",
				automation_not_following: "The charger does not follow your automation: Control asks to charge, but no power goes to the car. Check that your automation is on."
			},
			continuous: "The car does not resume after a pause by itself. Control therefore plans without pauses.",
			unreachable: "Not full in time: {goal} does not fit before {time}. Control charges as much as it can.",
			dialog: {
				title: "Adjust charging",
				ready_by: "Ready by",
				ready_date: "Date",
				goal_kwh: "Add",
				goal_soc: "Charge to",
				not_before: "Not before",
				not_before_day: "From which day",
				today: "Today ({date})",
				tomorrow: "Tomorrow ({date})",
				not_before_empty: "Empty: Control charges right after plugging in.",
				not_before_window: "Control only charges between {from} and {until}.",
				not_before_late: "Not before must lie before Ready by.",
				title_next: "Next time you plug in",
				next_info: "No car is plugged in yet. Control remembers this and uses it when you plug in, then goes back to the settings. Plug in after the start time and Control charges right away, until Ready by.",
				current: "Charging current",
				current_auto: "Automatic ({min}–{max} A)",
				current_fixed: "Fixed",
				current_info: "Fixed: ZEPHYR plans with {a} A × {phases} phases ≈ {kw} and Control keeps the current. If the grid gets too full, Control still goes lower. {when}; then back to the settings.",
				when_session: "Only for this session",
				when_next: "Only for the next session",
				clear_next: "Clear",
				replan: "ZEPHYR plans again after saving.",
				date_once: "A different date applies to this session only; the next one gets the time from the settings again.",
				cancel: "Cancel",
				save: "Save"
			},
			by_switch: "switch",
			one_phase: "1 phase ({line})",
			app_steers: "the app of {car} steers",
			the_car: "the car",
			and: "and",
			charges: "Charges",
			charging: "Charging",
			solar_over: "Solar to spare",
			assumed_hint: "A car is always plugged in: Control plans a session every day, ready by {time}.",
			cloud: "Works through the cloud: reacts slowly to the grid.",
			car: "Car",
			other_car: "Other car",
			app_charges: "The app charges",
			no_app_window: "No window from the app known yet.",
			advice: "ZEPHYR's advice",
			advice_good: "The app's window is good",
			advice_set: "Set in the app of {app}: {from} – {to}",
			advice_good_sub: "it cannot be cheaper before {time}",
			advice_sub: "saves {saving} · {energy} for {cost}",
			power: "Power",
			assumed: "(assumed)",
			measured: "measured ± {power}",
			accept: "Take over",
			external_note: "Control does not steer this charger: it counts in the plan and the grid room.",
			legend_app: "The app's window",
			legend_advice: "Advice for the app",
			sun: "Sun",
			follows_solar: "The charger follows the sun itself",
			request: {
				label: "Control asks",
				charge: "charge",
				solar: "solar",
				off: "nothing",
				one_phase: "1 phase",
				phases: "{n} phases",
				note: "Control asks; your automation switches. Control writes nothing to the charger itself."
			},
			by_automation: "through your own automation",
			row: {
				charges: "charges {time}",
				from: "from {time}",
				next: "Next time: {parts}",
				ready_short: "ready by {time}",
				amps: "{a} A",
				week_later: "leaving {time}, planning along",
				kept_on: "full, charging stays on",
				charging_now: "charging now {power}",
				app_charges: "app charges {time}",
				mode: {
					plan: "Plan",
					now: "Now",
					solar: "Sun",
					off: "Off"
				}
			},
			via_evcc: "via EVCC (Control steers)"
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
				normal: "normal",
				avoid: "off: power expensive",
				own_plan: "plan of EVCC or the app"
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
			auto_planned: "{name} planned by itself",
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
				shadow: "Plan only",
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
				shadow: "Plan only",
				planned: "Planned",
				wait_sun: "Waiting for sun",
				idle: "Nothing planned",
				avoiding: "Off: power expensive",
				left_off: "Still off",
				assumed_state: "Infrared",
				boost_limit: "Boosted enough",
				lowering: "Lowered: power expensive"
			},
			note: {
				kept_changing: "Changed by something else 3 times, likely a schedule or automation. Control puts back its own part and waits until tomorrow.",
				set_back: "Set back by you: no more boost today. Choose a mode to boost again.",
				blocked: "Changed by you. Control waits until tomorrow and leaves your change alone.",
				other_state_sg: "In another state ({n}, {state}) — Control does nothing until it is back on normal.",
				other_state_switch: "Already switched on by someone else — Control does nothing.",
				other_captain: "Someone else controls this device. Choose a mode to take over.",
				device_off_airco: "The air conditioner is off. Control only boosts when it is on heating or cooling, and never switches it on itself.",
				device_off: "Switched off. Control only boosts when it is on, and never switches it on itself.",
				waiting_device: "Waiting for the device to show its settings. After a boost Control sets the old ones back as soon as it can.",
				at_limit: "Already at the limit ({limit}): Control does not boost further now.",
				grid_limit: "Not now: the grid is full.",
				no_zephyr: "No connection with ZEPHYR: no boost.",
				solar: "Solar only: Control boosts as soon as there is solar to spare.",
				avoiding: "Control switched the air conditioner off: power is expensive now. The expensive moment lasts until {until}. Control does not switch it back on itself.",
				left_off: "The air conditioner has been off since {since}. The expensive moment is over: switch it back on when you want it warm.",
				no_zephyr_avoid: "Off at expensive moments works once ZEPHYR can choose the expensive moments (newer version).",
				too_cold: "Not off today: the room is below {min}.",
				assumed_state: "This air conditioner is controlled by infrared. Home Assistant then does not know for sure whether it is on or what it does, so Control does not steer it.",
				water_cold: "Water below {water_min}: heating now, also outside a block.",
				boost_limit: "Boosted enough today: the daily maximum ({max_boosts}) is reached. Tomorrow again.",
				lowering: "Lowered until {until}: {to} (was {from}), power is expensive now. Afterwards Control sets {from} back.",
				too_warm: "Not off today: the room is above {max}."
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
			next: "Next",
			room_now: "Room now",
			was: "was {before}",
			turn_on: "Switch back on",
			turn_on_as: "Switch back on · {before}",
			turn_on_you: "You do this, not Control: as in the air conditioner's app.",
			avoid: "Off at expensive moments",
			avoid_block: "at most {min} min in a row",
			avoid_day: "{hours} hours a day",
			avoid_min: "not below {temp}",
			avoid_max: "not above {temp}",
			off_blocks: "Off blocks",
			saves: "Saves",
			assumed_hint: "No controls here. To include it anyway, use an air conditioner with its own integration (wifi or cloud).",
			boosts: "Boosts",
			boosts_of: "{n} of {max} today",
			until: "until {time}",
			curve: "Heating curve",
			curve_boost_max: "boost, at most {max}",
			avoid_off: "Switch off at expensive moments",
			avoid_lower: "{deg} °C down at expensive moments",
			avoid_raise: "{deg} °C up at expensive moments"
		},
		shadow_mode: {
			title: "Plan only for everything",
			on: "Plan only for everything is on",
			explain: "Control plans everything with ZEPHYR and shows it here, but switches nothing: no appliance, charger or air conditioner.",
			turn_off: "Turn off",
			switch: "For all devices: plan and show, switch nothing",
			switch_hint: "To see what Control would do, before it may really switch. Stays on after a restart.",
			would: "Would now:",
			would_later: "Would:",
			would_start: "start at {time}",
			would_charge: "charge at {power}",
			would_charge_window: "Would charge",
			would_boost: "boost until {time}",
			would_boost_to: "boost to {temp} until {time}",
			would_boost_at: "boost at {time}",
			would_off: "switch off until {time} (power expensive)",
			would_off_at: "switch off {from} – {to}",
			external: "Plan only changes nothing here: Control does not steer this charge point anyway."
		},
		evcc: {
			state: {
				unreachable: "Unreachable",
				two_controllers: "Two controllers",
				charging: "Charging",
				charging_solar: "Charging on solar",
				no_car: "No car",
				off: "Off",
				planned: "Planned",
				solar: "Waiting for sun",
				now: "Charging now",
				idle: "Nothing planned"
			},
			mode: {
				off: "Off",
				now: "Now",
				minpv: "Min+PV",
				pv: "PV"
			},
			mode_is: "mode: {mode}",
			steers_itself: "steers itself",
			car_connected: "car connected",
			no_answer: "EVCC does not answer",
			charges: "EVCC charges",
			charges_short: "EVCC charges {plan}",
			now_word: "now",
			power_now: "Power now",
			ready: "Ready by",
			saved: "Saved",
			no_car: "No car connected.",
			not_steered: "Want Control to steer EVCC by ZEPHYR's plan? In Settings → Change for this charge point, choose Who steers = Control.",
			note: {
				unreachable: "EVCC is unreachable. ZEPHYR plans without EVCC's plan until it is back.",
				loadpoint_not_found: "EVCC answers, but this loadpoint does not exist there (any more). Check the loadpoint under Change.",
				battery_control: "EVCC also controls the home battery, so ZEPHYR and EVCC both steer it: turn battery control off in EVCC.",
				solar: "EVCC charges on solar. ZEPHYR sees the charging live, but not in advance.",
				no_fixed_blocks: "This ZEPHYR cannot take EVCC's plan into account yet (newer version needed).",
				grid_limit: "Above the grid limit from {from} to {to}."
			}
		},
		found: {
			title: "Found in ZEPHYR",
			count: "{n} not in Control yet",
			explain: "These appliances are in ZEPHYR, but not here yet. Taking over puts them in Control on plan only: you first see what Control would do.",
			brand: "{brand} found: Control can start it",
			plug: "Smart plug found: Control can switch it on",
			reason: {
				no_brand_or_plug: "No brand or smart plug found. Choose how Control starts it.",
				no_entities: "ZEPHYR does not tell yet how it is measured (newer ZEPHYR needed). Choose how Control starts it.",
				removed_before: "Removed from Control before."
			},
			take: "Take over",
			taking: "Busy…",
			take_all: "Take over all ({n})",
			add_self: "Add yourself…",
			other: "Other appliances in ZEPHYR ({n})",
			other_hint: "Control usually cannot start these (a fridge, a PC). To steer one anyway, add it yourself."
		},
		ready: {
			title: "Appliances",
			proposal: "ZEPHYR suggests: {plan}",
			asking: "Asking ZEPHYR for a proposal…",
			no_proposal_why: "No proposal from ZEPHYR: {why}",
			start_unavailable: "Control cannot start this appliance now: its start button is unavailable. Is remote start off on the appliance?",
			no_proposal: "No proposal from ZEPHYR",
			other: "Other…",
			plan_at: "Plan at {time}",
			all: "Plan all as proposed",
			all_cost: "Plan all as proposed ({cost})",
			plan_only: "plan only",
			saves: "saves {value}",
			ready_by: "ready by {time}",
			change: "Change…"
		},
		climate_rows: {
			title: "Rules for {name}",
			rules: "Rules…",
			winter: "Winter · October – March",
			summer: "Summer · April – September",
			plan: "Planning (in Settings)",
			plan_sub: "Follow the plan or Plan only is set in Settings, at the airco. Without a plan there are no buttons on the card.",
			off_at: "Off at",
			off_at_sub: "every day · when it is already off, nothing happens",
			off_at_short: "off at {time}",
			dear: "Off when power is expensive",
			dear_sub: "red in the chart · not below {min} · in winter only",
			dear_short: "off when expensive",
			dear_short_at: "off when expensive ({span})",
			solar: "Solar only",
			solar_sub: "cools or heats extra with spare solar",
			solar_short: "solar only",
			no_rules: "no rules",
			on_until: "On until {time}",
			close: "Close",
			save: "Save",
			plan_label: "Planning",
			plan_none: "None"
		},
		diag: {
			title: "Help with a problem",
			text: "Does a device not do what you expect? Download the diagnostics and send them with your report. They contain no names, entities, serial numbers or addresses.",
			button: "Download diagnostics",
			done: "Downloaded: {file}"
		},
		charging: { title: "Charging" },
		unusable: {
			chip: "Settings not usable",
			fix: "Change…",
			settings: "Settings not usable: {why}",
			other: "Control cannot use these settings. Open Change to see what is missing.",
			error: {
				charger_entities_required: "The switch is missing, or car connected / a car is always there.",
				connected_states_required: "No state is chosen that means car connected.",
				select_options_required: "It is not chosen which modes of the select mean off and charge.",
				stop_required: "The button or script that stops charging is missing.",
				phase_options_required: "It is not chosen which options mean one and three phases.",
				power_entity_required: "The charger's power sensor is missing.",
				current_range: "The minimum and maximum current do not fit (6–63 A).",
				phases_1_or_3: "The number of phases must be 1 or 3.",
				battery_required: "With a battery sensor, the battery size is missing.",
				evcc_url_required: "The address of EVCC is missing.",
				unknown_adapter: "The kind of charger is unknown."
			}
		},
		display: {
			title: "Display",
			language: "Language",
			lang_auto: "Automatic",
			lang_nl: "Nederlands",
			lang_en: "English",
			language_help: "Automatic follows the language of your Home Assistant profile. Only for this browser; texts of Home Assistant itself always follow your profile.",
			theme: "Theme",
			theme_auto: "Automatic",
			theme_light: "Light",
			theme_dark: "Dark",
			theme_help: "Automatic follows Home Assistant. Light or Dark holds for this browser only."
		}
	}
};
function dt(e) {
	return e?.toLowerCase().startsWith("nl") ? "nl" : "en";
}
function M(e, t, n = {}) {
	let r = (e) => {
		let n = e;
		for (let e of t.split(".")) {
			if (typeof n != "object" || !n) return;
			n = n[e];
		}
		return typeof n == "string" ? n : void 0;
	};
	return (r(ut[e]) ?? r(ut.en) ?? t).replace(/\{(\w+)\}/g, (e, t) => t in n ? String(n[t]) : e);
}
function ft(e, t) {
	let n = M(e, `unusable.error.${t}`);
	return n === `unusable.error.${t}` ? M(e, "unusable.other") : n;
}
// src/kinds.ts
var pt = {
	washer: b`<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="13" r="5"/><circle cx="8" cy="5.5" r="0.6"/>`,
	dishwasher: b`<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8h16"/><path d="M8 13h8M8 16h8"/>`,
	dryer: b`<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="13" r="5"/><path d="M9.5 13a2.5 2.5 0 0 1 5 0"/>`,
	charger: b`<rect x="4" y="3" width="11" height="18" rx="2"/><path d="M7 7h5"/><path d="M10.5 10 8 14h3l-2 4"/><path d="M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-2-2"/>`,
	airco: b`<rect x="2.5" y="5" width="19" height="8" rx="2"/><path d="M5.5 10.5h13"/><path d="M8 16c0 1.5-1 2-1 3.5M12 16c0 1.5-1 2-1 3.5M16 16c0 1.5-1 2-1 3.5"/>`,
	heat_pump: b`<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="10" cy="12" r="4"/><path d="M10 8v8M6 12h8"/><path d="M17 9v6"/>`,
	car: b`<path d="M4 16v-3l2-5h12l2 5v3"/><rect x="3" y="13" width="18" height="5" rx="1.5"/><circle cx="7.5" cy="18.5" r="1.5"/><circle cx="16.5" cy="18.5" r="1.5"/>`,
	boiler: b`<rect x="6" y="2.5" width="12" height="19" rx="5"/><path d="M12 8c-1.6 2-2.4 3.3-2.4 4.4a2.4 2.4 0 0 0 4.8 0C14.4 11.3 13.6 10 12 8z"/>`
};
function N(e, t = 40) {
	let n = e && e in pt ? e : "washer", r = Math.round(t * .6);
	return y`<span
    style="flex:none;width:${t}px;height:${t}px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--z-k-${n});color:var(--z-k-${n}-fg)"
    ><svg width=${r} height=${r} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${pt[n]}</svg></span
  >`;
}
// src/theme.ts
var P = o`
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
    --z-k-car: #efe9fb;
    --z-k-car-fg: #5b3fc4;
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
    --z-k-car: #2a2347;
    --z-k-car-fg: #b7a6f0;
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
`, mt = "zephyr_control_language", ht = "zephyr_control_theme", gt = "zephyr-control-prefs", _t = {};
function vt(e) {
	try {
		return window.localStorage.getItem(e);
	} catch {
		return null;
	}
}
function yt(e, t) {
	try {
		t === "auto" ? window.localStorage.removeItem(e) : window.localStorage.setItem(e, t);
	} catch {}
	window.dispatchEvent(new Event(gt));
}
function bt() {
	let e = _t.lang ?? vt(mt);
	return e === "nl" || e === "en" ? e : "auto";
}
function xt(e) {
	_t.lang = e, yt(mt, e);
}
function St() {
	let e = _t.theme ?? vt(ht);
	return e === "light" || e === "dark" ? e : "auto";
}
function Ct(e) {
	_t.theme = e, yt(ht, e);
}
function wt(e, t = bt()) {
	return t === "auto" ? dt(e?.locale?.language ?? e?.language) : t;
}
function Tt(e, t = St()) {
	return t === "auto" ? !!e?.themes?.darkMode : t === "dark";
}
function F(e, t) {
	let n = e?.locale?.language ?? e?.language;
	return n && dt(n) === t ? n : t;
}
// \0@oxc-project+runtime@0.161.0/helpers/esm/decorate.js
function I(e, t, n, r) {
	var i = arguments.length, a = i < 3 ? t : r === null ? r = Object.getOwnPropertyDescriptor(t, n) : r, o;
	if (typeof Reflect == "object" && typeof Reflect.decorate == "function") a = Reflect.decorate(e, t, n, r);
	else for (var s = e.length - 1; s >= 0; s--) (o = e[s]) && (a = (i < 3 ? o(a) : i > 3 ? o(t, n, a) : o(t, n)) || a);
	return i > 3 && a && Object.defineProperty(t, n, a), a;
}
// src/log.ts
var Et = class extends S {
	constructor(...e) {
		super(...e), this.language = "en", this.data = null, this.dark = !1;
	}
	get locale() {
		return F(this.hass, this.language);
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
		let n = this.language, r = `log.${e.event}`, i = M(n, r, {
			name: t,
			energy: D(e.energy_kwh, this.locale) ?? ""
		});
		if (i === r && (i = `${t}: ${e.event}`), e.event === "started" && e.by) {
			let t = M(n, `log.by.${e.by}`);
			t !== `log.by.${e.by}` && (i += `, ${t}`);
		}
		return i;
	}
	render() {
		let e = this.data?.log ?? [];
		if (!e.length) return y``;
		let t = this.language, n = this.data?.today, r = [];
		return n?.cost_eur != null && r.push(M(t, "log.today_cost", { amount: j(n.cost_eur, this.locale) })), n?.saved_eur != null && r.push(M(t, "log.today_saved", { amount: j(n.saved_eur, this.locale) })), y`<section class="card">
      <div class="head">
        <h2>${M(t, "log.title")}</h2>
        ${r.length ? y`<span class="muted small">${r.join(" · ")}</span>` : x}
      </div>
      ${e.map((e) => {
			let t = this.who(e.id);
			return y`<div class="row">
          <span class="time muted">${ct(Date.parse(e.at), this.locale)}</span>
          ${N(t.kind, 24)}
          <span class="what ${e.event === "failed" ? "bad" : ""}">${this.text(e, t.name)}</span>
          <span class="cost muted">${e.cost_eur == null ? "—" : j(e.cost_eur, this.locale)}</span>
        </div>`;
		})}
    </section>`;
	}
	static {
		this.styles = [P, o`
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
I([C({ attribute: !1 })], Et.prototype, "hass", void 0), I([C({ attribute: !1 })], Et.prototype, "language", void 0), I([C({ attribute: !1 })], Et.prototype, "data", void 0), I([C({
	type: Boolean,
	reflect: !0
})], Et.prototype, "dark", void 0), Et = I([k("zephyr-control-log")], Et);
// src/build.ts
var Dt = "zephyr-control-build:13a03dcee731", Ot = Dt.slice(21);
function kt(e, t = Ot) {
	return !!e && t !== "dev" && e !== t;
}
// src/off.ts
var At = [
	"summary",
	"chart",
	"charge",
	"ready",
	"climate",
	"log",
	"live",
	"planview",
	"hass"
];
function jt(e) {
	let t = new URLSearchParams(e).get("zephyr_control_off");
	if (!t) return [];
	let n = new Set(t.split(",").map((e) => e.trim().toLowerCase()));
	return n.has("all") ? [...At] : At.filter((e) => n.has(e));
}
function Mt() {
	try {
		return jt(window.location.search);
	} catch {
		return [];
	}
}
// src/overview-rules.ts
var Nt = 9e5;
function L(e, t) {
	let n = Date.parse(e), r = Date.parse(t);
	return Number.isNaN(n) || Number.isNaN(r) || r <= n ? null : (e) => {
		if (!e) return null;
		let t = Date.parse(e);
		return Number.isNaN(t) ? null : Math.min(1, Math.max(0, (t - n) / (r - n)));
	};
}
function R(e, t, n, r) {
	let i = e(t), a = e(n);
	return i === null || a === null || a <= i ? null : {
		from: i,
		to: a,
		kind: r
	};
}
function Pt(e, t) {
	let n = L(e.now, e.horizon_end);
	if (!n) return [];
	if (t.state === "running" || t.state === "starting") {
		let r = R(n, t.started_at ?? e.now, t.planned_finish, "running");
		return r ? [r] : [];
	}
	if (![
		"planned",
		"waiting",
		"shadow"
	].includes(t.state)) return [];
	let r = R(n, t.planned_start, t.planned_finish, "planned");
	if (r) return [r];
	let i = R(n, t.window_start, t.window_end, "window");
	return i ? [i] : [];
}
function Ft(e, t) {
	let n = L(e.now, e.horizon_end);
	if (!n) return [];
	let r = [];
	if (t.control === "external") {
		let e = t.external_window, r = e ? R(n, e.start, e.end, "window") : null;
		return r ? [r] : [];
	}
	for (let e of t.blocks) {
		let i = R(n, e.start, e.end, t.mode === "solar" ? "solar" : "planned");
		i && r.push(i.from === 0 && t.state === "charging" ? {
			...i,
			kind: t.mode === "solar" ? "solar" : "running"
		} : i);
	}
	return r;
}
function It(e, t) {
	let n = L(e.now, e.horizon_end);
	if (!n || t.mode === "off") return [];
	let r = [];
	for (let e of t.blocks) {
		let i = R(n, e.start, e.end, "planned");
		i && r.push(i.from === 0 && t.state === "boosting" ? {
			...i,
			kind: "running"
		} : i);
	}
	for (let e of t.avoid ? t.avoid_blocks ?? [] : []) {
		let t = R(n, e.start, e.end, "avoid");
		t && r.push(t);
	}
	return r.sort((e, t) => e.from - t.from);
}
function Lt(e, t) {
	if (!t) return null;
	let n = L(e.now, e.horizon_end);
	if (!n) return null;
	let r = t, i = /^(\d{1,2}):(\d{2})$/.exec(t);
	if (i) {
		let t = new Date(Date.parse(e.now));
		t.setHours(Number(i[1]), Number(i[2]), 0, 0), t.getTime() < Date.parse(e.now) && t.setDate(t.getDate() + 1), r = t.toISOString();
	}
	let a = n(r);
	return a === null || a <= 0 || a >= 1 ? null : a;
}
function Rt(e, t) {
	if (e.state !== "running") return null;
	let n = e.started_at ? Date.parse(e.started_at) : NaN, r = e.planned_finish ? Date.parse(e.planned_finish) : NaN;
	return Number.isNaN(n) || Number.isNaN(r) || r <= n ? null : Math.round(Math.min(100, Math.max(0, 100 * (t - n) / (r - n))));
}
function zt(e, t) {
	if (!e) return null;
	let n = Date.parse(e);
	return Number.isNaN(n) || n <= t ? null : Math.ceil((n - t) / 6e4);
}
function Bt(e) {
	if (e.cost_eur === null || e.cost_now_eur === null) return null;
	let t = e.cost_now_eur - e.cost_eur;
	return t > .005 ? t : null;
}
function Vt(e) {
	return {
		now: e.appliances.find((e) => e.state === "running" || e.state === "starting") ?? null,
		next: e.appliances.filter((e) => ["planned", "waiting"].includes(e.state) && (e.planned_start || e.window_start)).sort((e, t) => Date.parse(e.planned_start ?? e.window_start) - Date.parse(t.planned_start ?? t.window_start))[0] ?? null
	};
}
var Ht = ["#65A982", "#238B57"], Ut = ["#D77979", "#C74747"], Wt = "#858B89", Gt = .1;
function Kt(e, t) {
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
function qt(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let r of e) {
		if (r.price === null || r.price === void 0) continue;
		let e = Kt(r.start, t), i = n.get(e);
		i ? i.push(r.price) : n.set(e, [r.price]);
	}
	let r = new Map([...n].map(([e, t]) => [e, {
		mean: t.reduce((e, t) => e + t, 0) / t.length,
		lo: Math.min(...t),
		hi: Math.max(...t)
	}]));
	return e.map((e) => {
		if (e.price === null || e.price === void 0) return null;
		let n = r.get(Kt(e.start, t));
		if (!n || n.mean <= 0) return Wt;
		let i = Math.abs(n.mean) * Gt, a = n.mean - i, o = n.mean + i;
		return e.price <= a ? Ht[(n.lo < a ? (a - e.price) / (a - n.lo) : 1) < .5 ? 0 : 1] : e.price >= o ? Ut[(n.hi > o ? (e.price - o) / (n.hi - o) : 1) < .5 ? 0 : 1] : Wt;
	});
}
function Jt(e, t) {
	let n = (e.timeline ?? []).filter((e) => !Number.isNaN(Date.parse(e.start))), r = L(e.now, e.horizon_end);
	if (!r || !n.some((e) => e.price !== null && e.price !== void 0)) return null;
	let i = n.map((e) => e.price).filter((e) => e != null), a = Math.min(0, ...i), o = Math.max(.01, ...i) - a, s = qt(n, t), c = [];
	return n.forEach((e, t) => {
		let n = Date.parse(e.start), i = r(e.start), a = r(new Date(n + Nt).toISOString());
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
function Yt(e) {
	if (!L(e.now, e.horizon_end)) return [];
	let t = Date.parse(e.now), n = Date.parse(e.horizon_end), r = (e) => (/* @__PURE__ */ new Date(Math.round((t + e * (n - t)) / 6e4) * 6e4)).toISOString(), i = (e, t, n, i) => {
		if (!i.length) return null;
		let a = [];
		for (let e of [...i].sort((e, t) => e.from - t.from)) {
			let t = a[a.length - 1];
			t && t.kind === e.kind && e.from - t.to < 1e-6 ? t.to = Math.max(t.to, e.to) : a.push({ ...e });
		}
		return {
			id: e,
			name: t,
			kind: n,
			spans: a,
			times: a.map((e) => ({
				start: r(e.from),
				end: r(e.to)
			})),
			alignEnd: a[0].from > .7
		};
	}, a = [];
	for (let t of e.appliances) {
		let n = i(t.id, t.name, t.kind ?? "washer", Pt(e, t));
		n && a.push(n);
	}
	for (let t of e.chargers ?? []) {
		let n = i(t.id, t.car?.name ?? t.name, "charger", Ft(e, t));
		n && a.push(n);
	}
	for (let t of e.evcc ?? []) {
		let n = L(e.now, e.horizon_end), r = [];
		for (let e of n ? t.blocks ?? [] : []) {
			let t = R(n, e.start, e.end, "window");
			t && r.push(t);
		}
		let o = i(t.id, t.name, "charger", r);
		o && a.push(o);
	}
	for (let t of e.climates ?? []) {
		let n = i(t.id, t.name, t.kind, It(e, t));
		n && a.push(n);
	}
	return a.sort((e, t) => e.spans[0].from - t.spans[0].from);
}
// src/timeline.ts
var Xt = "plan-appliance", Zt = class extends S {
	constructor(...e) {
		super(...e), this.language = "en", this.data = null, this.dark = !1;
	}
	get locale() {
		return F(this.hass, this.language);
	}
	rows(e) {
		let t = e.appliances.map((t) => ({
			id: t.id,
			name: t.name,
			kind: t.kind ?? "washer",
			spans: Pt(e, t),
			goal: ["planned", "waiting"].includes(t.state) ? Lt(e, t.done_by) : null,
			charger: !1
		}));
		for (let n of e.chargers ?? []) t.push({
			id: n.id,
			name: n.name,
			kind: "charger",
			spans: Ft(e, n),
			goal: n.state === "idle" ? null : Lt(e, n.ready_by),
			charger: !0
		});
		return t;
	}
	render() {
		let e = this.data;
		if (!e) return y``;
		let t = this.rows(e);
		if (!t.length) return y``;
		let n = Jt(e, this.hass?.config?.time_zone);
		return n ? this.chart(e, n, t) : this.plain(e, t);
	}
	chart(e, t, n) {
		let r = this.language, i = this.locale, a = Yt(e), o = t.bars.filter((e) => e.price !== null), s = o[0]?.price ?? null, c = Math.min(...o.map((e) => e.price)), l = Math.max(...o.map((e) => e.price)), u = [...new Set(n.map((e) => e.goal).filter((e) => e !== null).map((e) => e.toFixed(4)))].map(Number), d = 1e3, f = 100 * (1 - t.zero);
		return y`<section class="card">
      <div class="title">
        <h2>${M(r, "overview.next24")}</h2>
        ${s === null ? x : y`<span class="muted small"
              >${M(r, "label.now")} <b class="now-price">${j(s, i)}</b> ·
              ${M(r, "overview.price_range", {
			lo: j(c, i),
			hi: j(l, i)
		})}</span
            >`}
      </div>
      ${a.length ? y`<div class="lanes">
            ${a.map((e) => y`<div class="lane">
                <span class="lane-label ${e.alignEnd ? "end" : ""}" style=${e.alignEnd ? `right:${(1 - e.spans[e.spans.length - 1].to) * 100}%` : `left:${e.spans[0].from * 100}%`}
                  >${N(e.kind, 20)}<b>${e.name}</b
                  ><span class="lane-times muted"
                    >${e.times.map((e) => `${ct(Date.parse(e.start), i)} – ${ct(Date.parse(e.end), i)}`).join(", ")}</span
                  ></span
                >
                ${e.spans.map((t) => y`<span class="lane-line ${t.kind}" style="left:${t.from * 100}%;width:${(t.to - t.from) * 100}%;--c:var(--z-k-${e.kind}-fg)"></span>`)}
              </div>`)}
          </div>` : x}
      <svg class="chart" viewBox="0 0 ${d} ${100}" preserveAspectRatio="none" role="img" aria-label=${M(r, "overview.chart_label")}>
        ${a.flatMap((e) => e.spans.filter((e) => e.kind !== "avoid").map((t) => b`<rect class="col" x=${t.from * d} y="0" width=${(t.to - t.from) * d} height=${100} style="fill:var(--z-k-${e.kind}-fg)" />`))}
        ${t.bars.map((e) => {
			let t = Math.abs(e.value) * 100, n = e.value >= 0 ? f - t : f;
			return b`<rect x=${e.from * d + .6} y=${n} width=${Math.max(.8, e.width * d - 1.2)} height=${t} style="fill:${e.colour ?? "transparent"}"><title>${ct(Date.parse(e.start), i)} · ${e.price === null ? "—" : j(e.price, i)}</title></rect>`;
		})}
        ${t.zero > .001 ? b`<rect x="0" y=${f - .3} width=${d} height="0.6" class="zero" />` : x}
        <rect x="0" y="0" width="3" height=${100} class="nowline" />
        ${u.map((e) => b`<rect x=${e * d - 1} y="0" width="3" height=${100} class="goalline" />`)}
      </svg>
      <div class="line">
        <div class="ticks">${this.ticks(e)}</div>
      </div>
      <div class="legend muted">
        <span><i class="sw" style="background:${Ht[1]}"></i>${M(r, "overview.legend.cheap")}</span>
        <span><i class="sw" style="background:${Wt}"></i>${M(r, "overview.legend.normal")}</span>
        <span><i class="sw" style="background:${Ut[1]}"></i>${M(r, "overview.legend.dear")}</span>
        ${u.length ? y`<span><i class="goal-sw"></i>${M(r, "overview.legend.ready_by")}</span>` : x}
        ${a.some((e) => e.kind === "charger" && e.spans.some((e) => e.kind === "window")) ? y`<span><i class="sw own"></i>${M(r, "overview.legend.own_plan")}</span>` : x}
        ${a.some((e) => e.spans.some((e) => e.kind === "avoid")) ? y`<span><i class="sw avoid"></i>${M(r, "overview.legend.avoid")}</span>` : x}
      </div>
    </section>`;
	}
	plain(e, t) {
		let n = this.language, r = t.every((e) => !e.spans.length), i = new Set(t.flatMap((e) => e.spans.map((e) => e.kind))), a = t.some((e) => e.goal !== null);
		return y`<section class="card">
      <div class="title"><h2>${M(n, "overview.next24")}</h2></div>
      ${t.map((e) => this.row(e, r))}
      <div class="line">
        <span class="label"></span>
        <div class="ticks">${this.ticks(e)}</div>
      </div>
      <div class="legend muted">
        ${i.has("running") ? y`<span><i class="sw running"></i>${M(n, "overview.legend.running")}</span>` : x}
        ${i.has("planned") ? y`<span><i class="sw planned"></i>${M(n, "overview.legend.planned")}</span>` : x}
        ${i.has("window") ? y`<span><i class="sw window"></i>${M(n, "overview.legend.window")}</span>` : x}
        ${i.has("avoid") ? y`<span><i class="sw avoid"></i>${M(n, "overview.legend.avoid")}</span>` : x}
        ${i.has("solar") ? y`<span><i class="sw solar"></i>${M(n, "overview.legend.solar")}</span>` : x}
        ${a ? y`<span><i class="goal-sw"></i>${M(n, "overview.legend.ready_by")}</span>` : x}
      </div>
    </section>`;
	}
	row(e, t) {
		let n = this.language;
		return y`<div class="line">
      <span class="label">${N(e.kind, 24)}<span class="name">${e.name}</span></span>
      <div class="track">
        ${e.spans.map((e) => y`<div class="span ${e.kind}" style="left:${e.from * 100}%;width:${Math.max(.8, (e.to - e.from) * 100)}%"></div>`)}
        ${e.goal === null ? x : y`<div class="goal" style="left:${e.goal * 100}%"></div>`}
        ${t && !e.charger ? y`<span class="none muted">${M(n, "overview.nothing_planned")}</span>
              ${y`<button
                    class="plan"
                    @click=${() => this.dispatchEvent(new CustomEvent(Xt, {
			detail: { id: e.id },
			bubbles: !0,
			composed: !0
		}))}
                  >
                    ${M(n, "button.plan")}
                  </button>`}` : x}
      </div>
    </div>`;
	}
	ticks(e) {
		let t = Date.parse(e.now), n = Date.parse(e.horizon_end), r = [y`<span style="left:0">${M(this.language, "label.now")}</span>`];
		if (Number.isNaN(t) || Number.isNaN(n) || n <= t) return r;
		let i = new Date(t);
		i.setMinutes(0, 0, 0), i.setHours(Math.ceil((i.getHours() + 1) / 6) * 6);
		for (let e = i.getTime(); e < n; e += 216e5) {
			let i = (e - t) / (n - t);
			i > .08 && i < .92 && r.push(y`<span class="mid" style="left:${i * 100}%">${ct(e, this.locale)}</span>`);
		}
		return r;
	}
	static {
		this.styles = [P, o`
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
      .sw.own {
        background: none;
        border: 2px dashed var(--z-muted);
        box-sizing: border-box;
      }
      .span.avoid,
      .sw.avoid {
        background: repeating-linear-gradient(135deg, var(--z-warn-text) 0 3px, transparent 3px 6px);
        border: 1px solid var(--z-warn-text);
        box-sizing: border-box;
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
        background: var(--c);
      }
      /* Off at an expensive moment (C6d): striped. */
      .lane-line.avoid {
        height: 4px;
        background: repeating-linear-gradient(135deg, var(--z-warn-text) 0 3px, transparent 3px 6px);
      }
      /* The app's window of a charger Control does not steer: dashed (C9). */
      .lane-line.window {
        height: 0;
        background: none;
        border-top: 3px dashed var(--c);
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
I([C({ attribute: !1 })], Zt.prototype, "hass", void 0), I([C({ attribute: !1 })], Zt.prototype, "language", void 0), I([C({ attribute: !1 })], Zt.prototype, "data", void 0), I([C({
	type: Boolean,
	reflect: !0
})], Zt.prototype, "dark", void 0), Zt = I([k("zephyr-control-timeline")], Zt);
// src/zephyr/format.ts
var Qt = "−", $t = /* @__PURE__ */ new Map(), en = /* @__PURE__ */ new Map();
function tn(e, t) {
	let n = `${e}|${JSON.stringify(t)}`, r = $t.get(n);
	return r || (r = new Intl.DateTimeFormat(e, t), $t.set(n, r)), r;
}
function nn(e, t) {
	let n = `${e}|${JSON.stringify(t)}`, r = en.get(n);
	return r || (r = new Intl.NumberFormat(e, t), en.set(n, r)), r;
}
function rn(e, t, n) {
	return nn(t, {
		minimumFractionDigits: n,
		maximumFractionDigits: n
	}).format(e);
}
function z(e, t) {
	let n = nn(t, {
		style: "currency",
		currency: "EUR",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	}).format(Math.abs(e));
	return e < 0 ? Qt + n : n;
}
function an(e, t, n = 1) {
	return `${rn(e, t, n)} kWh`;
}
function on(e, t) {
	return `${rn(Math.round(e), t, 0)} %`;
}
function B(e, t, n) {
	return tn(t, {
		hour: "2-digit",
		minute: "2-digit",
		hour12: !1,
		timeZone: n
	}).format(new Date(e));
}
function sn(e, t, n) {
	return tn(t, {
		weekday: "short",
		day: "numeric",
		month: "short",
		timeZone: n
	}).format(new Date(e));
}
// src/zephyr/i18n.ts
var cn = {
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
			force_since: "Aan sinds {time}",
			planned: "Gepland",
			saves: "scheelt {value}",
			lanes_title: "Apparaten in het plan",
			lanes_hint: "vol = gepland · omlijnd = alleen plannen · gestreept = uit bij duur · streep = klaar om",
			lane_nothing: "niets gepland",
			lane_plan: "Plannen…",
			lane_running: "bezig",
			lane_shadow: "alleen plannen",
			lane_external: "eigen plan",
			lane_avoid: "uit op dure momenten",
			lane_ready_by: "klaar om",
			legend: "Legenda",
			legend_group_price: "Prijs",
			legend_group_battery: "Thuisaccu",
			legend_group_solar: "Zon",
			legend_cheap: "goedkoop",
			legend_normal: "normaal",
			legend_dear: "duur",
			legend_lane_planned: "gekozen",
			legend_lane_shadow: "alleen plannen",
			legend_lane_external: "plan van EVCC of de app",
			legend_lane_avoid: "uit op dure momenten",
			lane_change: "Wijzigen…",
			lanes_tap: "Tik op een rij voor tijd en kosten.",
			lane_until: "mag draaien tot {time}"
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
			force_since: "On since {time}",
			planned: "Planned",
			saves: "saves {value}",
			lanes_title: "Devices in the plan",
			lanes_hint: "solid = planned · outlined = plan only · striped = off when dear · stripe = ready by",
			lane_nothing: "nothing planned",
			lane_plan: "Plan…",
			lane_running: "running",
			lane_shadow: "plan only",
			lane_external: "own plan",
			lane_avoid: "off at expensive moments",
			lane_ready_by: "ready by",
			legend: "Legend",
			legend_group_price: "Price",
			legend_group_battery: "Home battery",
			legend_group_solar: "Solar",
			legend_cheap: "cheap",
			legend_normal: "normal",
			legend_dear: "expensive",
			legend_lane_planned: "chosen",
			legend_lane_shadow: "plan only",
			legend_lane_external: "plan of EVCC or the app",
			legend_lane_avoid: "off at expensive moments",
			lane_change: "Change…",
			lanes_tap: "Tap a lane for time and cost.",
			lane_until: "may run until {time}"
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
function ln(e, t, n = {}) {
	let r = (e) => {
		let n = e;
		for (let e of t.split(".")) {
			if (typeof n != "object" || !n) return;
			n = n[e];
		}
		return typeof n == "string" ? n : void 0;
	};
	return (r(cn[e]) ?? r(cn.en) ?? t).replace(/\{(\w+)\}/g, (e, t) => t in n ? String(n[t]) : e);
}
// src/zephyr/plan.ts
function un(e, t) {
	return Math.max(0, Math.min(100, (e - t.lo) / (t.hi - t.lo) * 100));
}
function dn(e, t, n) {
	if (!t?.length) return [];
	let r = new Map(t.map((e) => [new Date(e.start).getTime(), e])), i = [], a = [], o = () => {
		if (a.length) {
			let e = (e) => (100 - un(e, n)).toFixed(2), t = a.map(({ i: t, f: n }) => `${t + .5},${e(n.buy)}`).join(" "), r = a.map(({ i: t, f: n }) => `${t + .5},${e(n.buy_high)}`), o = a.map(({ i: t, f: n }) => `${t + .5},${e(n.buy_low)}`).reverse();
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
var V = (e, t) => tn("en-CA", {
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
	timeZone: t
}).format(new Date(e));
function fn(e, t) {
	let n = [];
	for (let r of e) {
		let e = V(r.start, t);
		n[n.length - 1] !== e && n.push(e);
	}
	return n;
}
function pn(e, t, n) {
	if (t === "both") return e;
	let r = fn(e, n)[t === "today" ? 0 : 1];
	return r ? e.filter((e) => V(e.start, n) === r) : [];
}
function mn(e, t, n) {
	let r = fn(e, n)[t];
	return r ? e.filter((e) => V(e.start, n) === r) : [];
}
function hn(e) {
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
function gn(e, t = Date.now()) {
	let n = e.findIndex((e) => !e.past);
	if (n !== 0) return n;
	let r = new Date(e[0].start).getTime();
	return t >= r && t < r + 9e5 ? 0 : -1;
}
function _n(e) {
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
function vn(e) {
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
function yn(e, t) {
	let n = t.hi - t.lo, r = Math.min(e, 0), i = Math.max(e, 0);
	return {
		bottom: (r - t.lo) / n * 100,
		height: Math.max((i - r) / n * 100, .8)
	};
}
function bn(e, t, n) {
	let r = tn("en-GB", {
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
function xn(e, t) {
	let n = gn(e), r = [];
	if (n >= 0 && t !== null) r.push(`${n},${(100 - t).toFixed(1)}`);
	else if (n < 0) {
		let t = e.find((e) => !e.past && e.soc !== null);
		t && t.soc !== null && r.push(`0,${(100 - t.soc).toFixed(1)}`);
	}
	return e.forEach((e, t) => {
		!e.past && e.soc !== null && r.push(`${t + 1},${(100 - e.soc).toFixed(1)}`);
	}), r.join(" ");
}
function Sn(e, t) {
	let n = gn(e), r = [], i = [];
	return e.forEach((e, t) => {
		e.past && (e.soc === null ? (i.length && r.push(i), i = []) : i.push(`${t + 1},${(100 - e.soc).toFixed(1)}`));
	}), i.length && (n >= 0 && t !== null && i[i.length - 1].startsWith(`${n},`) && i.push(`${n},${(100 - t).toFixed(1)}`), r.push(i)), r.filter((e) => e.length > 1).map((e) => e.join(" "));
}
function Cn(e) {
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
function wn(e, t) {
	return e <= .005 ? null : Math.round((t - e) / e * 100);
}
function Tn(e, t) {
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
function En(e, t) {
	let n = e.filter((e) => !e.past && e.sell !== null && e.sell < 0);
	if (!n.length) return null;
	let r = fn(e, t)[0], i = n.some((e) => V(e.start, t) === r), a = n.some((e) => V(e.start, t) !== r);
	return {
		hours: n.length / 4,
		cost: n.reduce((e, t) => e + (t.export_cost ?? 0), 0),
		when: i && a ? "both" : i ? "today" : "tomorrow"
	};
}
var Dn = .1;
function On(e, t, n = Dn) {
	let r = /* @__PURE__ */ new Map();
	for (let n of e) {
		if (n.buy === null) continue;
		let e = V(n.start, t), i = r.get(e);
		i ? i.push(n.buy) : r.set(e, [n.buy]);
	}
	let i = new Map([...r].map(([e, t]) => [e, {
		mean: t.reduce((e, t) => e + t, 0) / t.length,
		lo: Math.min(...t),
		hi: Math.max(...t)
	}])), a = /* @__PURE__ */ new Map();
	for (let r of e) {
		if (r.buy === null) continue;
		let e = i.get(V(r.start, t));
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
var kn = ["#65A982", "#238B57"], An = ["#D77979", "#C74747"];
function jn(e) {
	if (!e || e.band === "mid") return null;
	let t = e.k < .5 ? 0 : 1;
	return (e.band === "cheap" ? kn : An)[t];
}
function Mn(e, t, n) {
	if (!e.force_charge) return null;
	let r = e.why_notes?.find((e) => e.code === "force_charge_none");
	if (r) return { key: r.cause === "full" ? "force_full" : "force_none" };
	let i = e.force_charge_at;
	if (!i) return { key: "force_on" };
	if (Date.parse(i) <= t) return { key: "force_now" };
	let a = V(new Date(t).toISOString(), n);
	return {
		key: V(i, n) === a ? "force_at" : "force_at_tomorrow",
		at: i
	};
}
// src/zephyr/theme.ts
var Nn = o`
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
`, Pn = o`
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
function Fn(e) {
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
var In = 9e5;
function Ln(e, t, n = .22) {
	let r = e.length;
	if (!r) return {
		columns: [],
		pills: [],
		rows: 0
	};
	let i = Date.parse(e[0].start), a = (e) => (Date.parse(e) - i) / In, o = [], s = [];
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
var Rn = "zephyr_control.period", zn = (e, t) => nn(t, { maximumFractionDigits: 2 }).format(e), Bn = [
	["today", "plan.today"],
	["tomorrow", "plan.tomorrow"],
	["both", "plan.both"]
];
function Vn() {
	try {
		let e = window.localStorage.getItem(Rn);
		return e === "today" || e === "tomorrow" ? e : "both";
	} catch {
		return "both";
	}
}
var H = class extends S {
	constructor(...e) {
		super(...e), this.uiLang = "en", this.locale = "en", this.timeZone = "UTC", this.narrow = !1, this.runs = [], this.devices = [], this.dark = !1, this.lanes = [], this.planned = null, this.embedded = !1, this.opts = {}, this.period = Vn(), this.sel = null, this.fcInfo = !1, this.legendOpen = !1, this.openLane = null, this.scrolledFor = "";
	}
	tr(e, t = {}) {
		return ln(this.uiLang, e, t);
	}
	pick(e) {
		this.period = e, this.dispatchEvent(new CustomEvent("zephyr-period", {
			detail: e,
			bubbles: !0,
			composed: !0
		})), this.sel = null, this.scrolledFor = "";
		try {
			window.localStorage.setItem(Rn, e);
		} catch {}
	}
	updated(e) {
		let t = this.renderRoot.querySelector(".scroll"), n = this.visible(), r = `${this.period}|${this.view?.now ?? ""}`;
		if (!t || t.scrollWidth <= t.clientWidth || this.scrolledFor === r) return;
		this.scrolledFor = r;
		let i = gn(n);
		i > 0 && (t.scrollLeft = Math.max(0, i - 8) / n.length * t.scrollWidth);
	}
	visible() {
		return this.view ? pn(this.view.quarters, this.period, this.timeZone) : [];
	}
	render() {
		let e = this.view;
		if (!e) return y`<section class="card">
        <div class="skeleton" aria-hidden="true"></div>
      </section>`;
		let t = this.visible(), n = mn(e.quarters, 0, this.timeZone), r = mn(e.quarters, 1, this.timeZone), i = hn(n), a = hn(r), o = gn(e.quarters), s = o >= 0 ? e.quarters[o] : void 0, c = this.period === "today" ? "plan.title_today" : this.period === "tomorrow" ? "plan.title_tomorrow" : "plan.title_both";
		return this.embedded ? this.renderEmbedded(e, t) : y`<section class="card" aria-label=${this.tr("plan.title")}>
      <div class="head">
        <h2>
          ${this.tr("plan.title")} · ${this.tr(c)}
          ${e.price_forecast?.slots.length ? y`<button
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
          ${Bn.map(([e, t]) => y`<button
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
            >${this.tr("plan.now", { time: s ? B(s.start, this.locale, this.timeZone) : "–" })}</span
          >
          <span class="value"
            >${s?.buy == null ? "–" : z(s.buy, this.locale)}</span
          >
        </div>
        ${this.statCell(n, i, "plan.today")}
        ${this.statCell(r, a, "plan.tomorrow", !0)}
        ${this.planned ? y`<div class="cell">
              <span class="cap">${this.tr("plan.planned")}</span>
              <span class="value"
                >${z(this.planned.cost, this.locale)}${this.planned.saving === null ? x : y`<span class="spread">${this.tr("plan.saves", { value: z(this.planned.saving, this.locale) })}</span>`}</span
              >
            </div>` : x}
      </div>
      ${this.notes(e)}
      ${t.length ? this.chart(t) : y`<p class="empty">${this.tr("plan.no_quarters")}</p>`}
      ${this.legend(t)}
      <slot></slot>
    </section>`;
	}
	renderEmbedded(e, t) {
		let n = gn(e.quarters), r = n >= 0 ? e.quarters[n] : void 0, i = hn(mn(e.quarters, 0, this.timeZone)), a = hn(mn(e.quarters, 1, this.timeZone)), o = (e) => e ? `${z(e.min.buy, this.locale)} – ${z(e.max.buy, this.locale)}` : null, s = this.opts.title ?? this.tr("card.prices_short"), c = this.opts.buttons ? y`<div
          class="cbuttons"
          role="group"
          aria-label=${this.tr("plan.period")}
        >
          ${Bn.map(([e, t]) => y`<button
                type="button"
                class=${this.period === e ? "on" : ""}
                aria-pressed=${this.period === e ? "true" : "false"}
                @click=${() => this.pick(e)}
              >
                ${this.tr(t)}
              </button>`)}
        </div>` : x;
		return y`<section
      class="card embedded compact"
      aria-label=${s || this.tr("card.prices_short")}
    >
      <div class="chead">
        <div class="ctop">
          <span
            >${s ? y`<b class="ctitle">${s}</b>` : x}
            <span class="cmuted">${this.tr("card.now_short")}</span>
            <b class="cnow"
              >${r?.buy == null ? "–" : z(r.buy, this.locale)}</b
            ></span
          >
          ${c}
        </div>
        <span class="cmuted cranges"
          >${i ? y`${this.tr("card.today_short")} <b>${o(i)}</b>` : x}
          ${i ? " · " : ""}${this.tr("card.tomorrow_short")}
          <b>${o(a) ?? this.tr("card.tomorrow_at")}</b></span
        >
      </div>
      ${t.length ? this.chart(t) : y`<p class="empty">${this.tr("plan.no_quarters")}</p>`}
    </section>`;
	}
	spreadText(e) {
		let t = e.max.buy, n = wn(e.avg, t);
		return n === null ? this.tr("plan.spread", { value: z(t - e.avg, this.locale) }) : this.tr("plan.spread", { value: `${n} %` });
	}
	statCell(e, t, n, r = !1) {
		let i = e.length ? sn(e[0].start, this.locale, this.timeZone) : "";
		return t ? y`<div class="cell">
      <span class="cap">${this.tr(n)} · ${i}</span>
      <span class="value"
        ><span class="range"
          >${z(t.min.buy, this.locale)} – ${z(t.max.buy, this.locale)}</span
        >
        <span
          class="spread"
          title=${this.tr("plan.spread_title")}
          >${this.spreadText(t)}</span
        ></span
      >
    </div>` : y`<div class="cell">
        <span class="cap">${this.tr(n)} · ${i}</span>
        <span class="value small">${this.tr("plan.unknown")}</span>
        <span class="sub">${r ? this.tr("plan.expected_at") : ""}</span>
      </div>`;
	}
	notes(e) {
		let t = [], n = Mn(e, Date.now(), this.timeZone);
		n && e.force_charge && t.push(y`<p
          class="note forced"
          title=${this.tr("plan.force_since", { time: B(e.force_charge, this.locale, this.timeZone) })}
        >
          ${this.tr(`plan.${n.key}`, { time: B(n.at ?? e.force_charge, this.locale, this.timeZone) })}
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
        </p>`), e.state === "no_prices" && t.push(y`<p class="note warn">${this.tr("plan.no_prices")}</p>`), e.state === "price_reserve" && t.push(y`<p class="note">${this.tr("plan.reserve")}</p>`);
		let r = e.curtail_mode === "curtail_off" ? En(e.quarters, this.timeZone) : null;
		return r && r.cost >= .01 && t.push(y`<p class="note warn negnote">
          ${this.tr(`plan.neg_${r.when}`, {
			hours: zn(r.hours, this.locale),
			euro: z(r.cost, this.locale)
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
        </p>`), t.length ? y`${t}` : x;
	}
	forecastInfo(e) {
		let t = e.price_forecast?.value !== "mid";
		return y`<div class="fcinfo" role="note">
      <p>
        <span class="fsw fbar"></span
        >${this.tr(t ? "plan.fc_info_bar_low" : "plan.fc_info_bar_mid")}
      </p>
      <p><span class="fsw fdash"></span>${this.tr("plan.fc_info_line")}</p>
      <p><span class="fsw fband2"></span>${this.tr("plan.fc_info_band")}</p>
      ${t ? y`<p class="muted">${this.tr("plan.fc_info_careful")}</p>` : x}
    </div>`;
	}
	chart(e) {
		let t = e.length, n = On(this.view?.quarters ?? e, this.timeZone), r = vn(e), i = e.length ? new Date(e[0].start).getTime() : 0, a = e.length ? new Date(e[t - 1].start).getTime() : 0;
		for (let e of this.view?.price_forecast?.slots ?? []) {
			let t = new Date(e.start).getTime();
			t >= i && t <= a && (r.hi = Math.max(r.hi, Math.ceil(e.buy_high * 20) / 20));
		}
		let o = gn(e), s = (e) => `${(e / t * 100).toFixed(3)}%`, c = fn(e, this.timeZone).length > 1 ? new Date(mn(e, 1, this.timeZone)[0].start).getTime() : null, l = c === null ? -1 : e.findIndex((e) => new Date(e.start).getTime() >= c), u = Ln(e, this.lanes.length ? [] : this.devices, this.narrow ? .12 : .17), d = u.rows * 26, f = this.embedded, p = bn(e, f ? this.period === "both" ? 12 : 6 : this.period === "both" ? 6 : 3, this.timeZone), m = this.sel !== null && this.sel < t ? this.sel : null, h = xn(e, this.view?.soc_now ?? null), g = Sn(e, this.view?.soc_now ?? null), _ = r.lo < 0 ? (0 - r.lo) / (r.hi - r.lo) * 100 : null;
		return y`<div class="scroll">
      <div
        class="chart ${t > 100 ? "wide" : ""} ${f ? "compact" : ""} ${!this.embedded && this.lanes.some((e) => e.note !== "nothing") ? "named" : ""}"
        style="--pills-h:${d ? d + 30 : 0}px"
      >
        ${u.pills.length ? y`<div class="pills" style="height:${d}px">
              ${u.pills.map((e) => y`<span
                  class="pill"
                  style="${e.right ? "right:0" : `left:${e.left.toFixed(3)}%`};top:${e.row * 26}px"
                  >${N(e.kind, 18)}${e.name}${this.narrow ? x : y` · ${B(e.start, this.locale, this.timeZone)}`}</span
                >`)}
            </div>` : x}
        <div class="axis left" aria-hidden="true">
          <span>${z(r.hi, this.locale)}</span
          ><span>${z((r.hi + r.lo) / 2, this.locale)}</span
          ><span>${z(r.lo, this.locale)}</span>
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
          ${u.columns.map((e) => y`<div
              class="col"
              style="left:${s(e.left)};width:${s(e.width)};background:var(--z-k-${e.kind}, var(--z-accent))"
            ></div>`)}
          <div class="grid" style="top:0"></div>
          <div class="grid" style="top:50%"></div>
          ${_ === null ? x : y`<div class="zero" style="bottom:${_}%"></div>`}
          ${e.map((e, t) => {
			if (e.buy === null) return x;
			let i = yn(e.buy, r), a = `bar${e.past ? " past" : ""}${e.indicative ? " ind" : ""}${t === o ? " cur" : ""}${t === m ? " focus" : ""}`, c = t === o || t === m ? null : jn(n.get(e.start)), l = e.sell !== null && e.sell < 0 ? yn(e.sell, r) : null;
			return y`<div
                class=${a}
                style="left:${s(t)};width:${s(1)};bottom:${i.bottom}%;height:${i.height}%${c ? `;--bar:${c}` : ""}"
              ></div>
              ${l ? y`<div class=${`neg${e.past ? " past" : ""}`} style="left:${s(t)};width:${s(1)};bottom:${l.bottom}%;height:${l.height}%"></div>` : x}
              ${(e.curtail_kwh ?? 0) > 0 ? y`<span class="cut" style="left:${s(t + .5)}" title=${this.tr("plan.curtail_mark")}></span>` : x}`;
		})}
          <svg
            viewBox="0 0 ${t} 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            ${dn(e, this.view?.price_forecast?.slots, r).map((e) => b`<polygon class="fband" points=${e.band}></polygon><polyline class="fline" points=${e.line}></polyline>`)}
            ${g.map((e) => b`<polyline class="halo" points=${e}></polyline><polyline class="soc measured" points=${e}></polyline>`)}
            ${h ? b`<polyline class="halo" points=${h}></polyline><polyline class="soc" points=${h}></polyline>` : x}
          </svg>
          ${l > 0 ? y`<div class="split" style="left:${s(l)}"></div>
                  <span class="dayname" style="left:calc(${s(l)} + 6px)"
                    >${sn(e[l].start, this.locale, this.timeZone)}</span
                  >` : x}
          ${o >= 0 ? y`<div class="nowline" style="left:${s(o)}"></div>
                  <span class="nowpill" style="left:${s(o)}"
                    >${this.tr("plan.now_short")}</span
                  >` : x}
          ${m === null ? x : this.tooltip(e[m], m, t)}
        </div>
        <div
          class="band"
          aria-hidden="true"
          ?hidden=${this.embedded && this.opts.lane === !1}
        >
          ${_n(e).map((e) => y`<div
                class=${e.past ? "seg past" : "seg"}
                style="flex:${e.count} 1 0;background:${e.action ? Fn(e.action) : "transparent"}"
              ></div>`)}
        </div>
        ${this.embedded ? x : y`${this.sun(e)} ${this.runLane(e)}`}
        <div class="ticks" aria-hidden="true">
          ${p.map((t) => y`<span style="left:${s(t)}">${B(e[t].start, this.locale, this.timeZone)}</span>`)}
        </div>
        ${this.embedded ? x : this.deviceLanes(e, o)}
      </div>
    </div>`;
	}
	deviceLanes(e, t) {
		let n = this.lanes.filter((e) => e.note !== "nothing");
		if (!n.length || !e.length) return x;
		let r = e.length, i = Date.parse(e[0].start), a = (e) => (Date.parse(e) - i) / 9e5, o = (e) => `${(Math.max(0, Math.min(r, e)) / r * 100).toFixed(3)}%`, s = (e) => B(e, this.locale, this.timeZone), c = (e) => {
			let t = [];
			return e.note !== "plan" && t.push(this.tr(`plan.lane_${e.note}`)), e.start && e.end && t.push(`${s(e.start)} – ${s(e.end)}`), e.cost !== null && t.push(z(e.cost, this.locale)), e.saving !== null && t.push(this.tr("plan.saves", { value: z(e.saving, this.locale) })), e.until && t.push(this.tr("plan.lane_until", { time: s(e.until) })), t.join(" · ");
		};
		return y`<div class="lanes" role="group" aria-label=${this.tr("plan.lanes_title")}>
      <div class="lhead">
        <b>${this.tr("plan.lanes_title")}</b
        >${this.narrow ? x : y`<span>${this.tr("plan.lanes_hint")}</span>`}
      </div>
      ${n.map((e) => {
			let n = e.blocks.filter((e) => a(e.end) > 0 && a(e.start) < r), i = e.readyBy === null ? null : a(e.readyBy), s = c(e), l = this.openLane === e.id;
			return y`<button
          type="button"
          class="lane"
          title=${`${e.name} · ${s}`}
          aria-expanded=${l ? "true" : "false"}
          @click=${() => this.openLane = l ? null : e.id}
        >
          <span class="lname">${N(e.kind, 18)}<b>${e.name}</b></span>
          <span class="ltrack"
            >${n.map((t) => y`<span
                class="lb ${t.kind}"
                style="left:${o(a(t.start))};width:calc(${o(a(t.end))} - ${o(a(t.start))});--k:var(--z-k-${e.kind}-fg, var(--z-accent))"
              ></span>`)}${i !== null && i > 0 && i < r ? y`<span class="lmark" style="left:${o(i)}"></span>` : x}${t >= 0 ? y`<span class="lnow" style="left:${o(t)}"></span>` : x}</span
          >
        </button>
        ${l ? y`<div class="lopen">
              <span>${s}</span>
              ${e.plannable ? y`<button
                    type="button"
                    class="lplan"
                    @click=${() => this.dispatchEvent(new CustomEvent("plan-appliance", {
				detail: { id: e.id },
				bubbles: !0,
				composed: !0
			}))}
                  >
                    ${this.tr("plan.lane_change")}
                  </button>` : x}
            </div>` : x}`;
		})}
      ${this.narrow ? x : y`<span class="ltip">${this.tr("plan.lanes_tap")}</span>`}
    </div>`;
	}
	runLane(e) {
		let t = Tn(e, this.runs);
		if (!t.length) return x;
		let n = e.length;
		return y`<div
      class="runlane"
      style="height:${(Math.max(...t.map((e) => e.row)) + 1) * 20}px"
      aria-label=${this.tr("plan.runs_label")}
    >
      ${t.map((e) => y`<div
            class="run"
            style="left:${(e.left / n * 100).toFixed(3)}%;width:${(e.width / n * 100).toFixed(3)}%;top:${e.row * 20}px"
            title=${e.name}
          >
            ${e.fixed ? "🔒 " : ""}${e.name}
          </div>`)}
    </div>`;
	}
	sun(e) {
		let t = Cn(e);
		return t ? y`<div class="sunlane" aria-hidden="true">
      ${t.map((e) => y`<div class="sq">
            ${e.height > 0 ? y`<i class=${`${e.past ? "" : "fut"}${e.over ? " over" : ""}`} style="height:${e.height}%"></i>` : x}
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
		return y`<div class="tip" role="status" style=${i}>
      <strong
        >${sn(e.start, this.locale, this.timeZone)}
        ${B(e.start, this.locale, this.timeZone)}</strong
      >
      ${e.buy === null ? y`<span>${this.tr("plan.unknown")}</span>` : y`<span
                >${this.tr("plan.tip_buy", { price: z(e.buy, this.locale) })}</span
              >
              <span class=${e.sell !== null && e.sell < 0 ? "negtext" : ""}
                >${this.tr("plan.tip_sell", { price: z(e.sell, this.locale) })}</span
              >
              ${(e.curtail_kwh ?? 0) > 0 ? y`<span
                      >${this.tr("plan.tip_curtail", {
			price: z(e.sell, this.locale),
			kwh: an(e.curtail_kwh ?? 0, this.locale, 1)
		})}</span
                    >` : (e.export_cost ?? 0) > 0 ? y`<span
                        >${this.tr("plan.tip_export_cost", { euro: z(e.export_cost ?? 0, this.locale) })}</span
                      >` : x}`}
      ${a ? y`<span>${a}</span>` : x}
      ${e.soc === null ? x : y`<span>${this.tr(e.past ? "plan.tip_soc_past" : "plan.tip_soc", { soc: on(e.soc, this.locale) })}</span>`}
      ${e.solar !== null && e.load !== null ? y`<span
              >${this.tr(e.past ? "plan.tip_energy_past" : "plan.tip_energy", {
			solar: an(e.solar, this.locale, 2),
			load: an(e.load, this.locale, 2)
		})}</span
            >` : x}
      ${e.excluded ? y`<span>${this.tr("plan.tip_airco", { kwh: an(e.excluded, this.locale, 2) })}</span>` : x}
      ${e.appliances ? y`<span>${this.tr("plan.tip_appliances", { kwh: an(e.appliances, this.locale, 2) })}</span>` : x}
    </div>`;
	}
	summary(e) {
		let t = hn(e);
		return t ? this.tr("plan.aria", {
			low: z(t.min.buy, this.locale),
			low_time: B(t.min.start, this.locale, this.timeZone),
			high: z(t.max.buy, this.locale),
			high_time: B(t.max.start, this.locale, this.timeZone)
		}) : this.tr("plan.title");
	}
	legend(e = []) {
		let t = y`<button
      type="button"
      class="ltoggle"
      aria-expanded=${this.legendOpen ? "true" : "false"}
      @click=${() => this.legendOpen = !this.legendOpen}
    >
      ${this.legendOpen ? "▾" : "▸"} ${this.tr("plan.legend")}
    </button>`;
		if (!this.legendOpen) return t;
		let n = e.some((e) => e.sell !== null && e.sell < 0), r = (e, t, n = "sw") => y`<span class="li"
        ><span class=${n} style="background:${e}"></span
        >${this.tr(t)}</span
      >`, i = (e, t) => y`<span class="li"><span class="lsw lb ${e}" style="--k:var(--z-accent)"></span>${this.tr(t)}</span>`, a = (e, t) => y`<div class="lgroup"><b>${this.tr(e)}</b><div class="legend">${t}</div></div>`;
		return y`<div class="lbox">
      ${t}
      ${a("plan.legend_group_price", y`${r(jn({
			band: "cheap",
			k: .6
		}) ?? "var(--z-bar)", "plan.legend_cheap")}${r("var(--z-bar)", "plan.legend_normal")}${r(jn({
			band: "dear",
			k: .6
		}) ?? "var(--z-bar)", "plan.legend_dear")}${n ? r("var(--z-red, #d64545)", "plan.legend_negative") : x}`)}
      ${a("plan.legend_group_battery", y`${r(Fn("charge"), "action.charge")}
        ${r(Fn("deliver"), "action.deliver")}
        ${r(Fn("hold"), "action.hold")}
        ${r(Fn("export"), "action.export")}
        ${e.some((e) => e.action === "hold_export") ? r(Fn("hold_export"), "action.hold_export") : x}
        ${e.some((e) => e.empty && !e.past) ? r(Fn("empty"), "plan.legend_empty") : x}
        <span class="li"><span class="line solid"></span>${this.tr("plan.legend_soc_past")}</span>
        <span class="li"><span class="line"></span>${this.tr("plan.legend_soc")}</span>`)}
      ${a("plan.legend_group_solar", y`${r("var(--z-solar)", "plan.legend_solar")}${r("var(--z-solar-over)", "plan.legend_solar_over")}`)}
      ${this.lanes.length ? a("plan.lanes_title", y`${i("planned", "plan.legend_lane_planned")}${i("shadow", "plan.legend_lane_shadow")}${i("external", "plan.legend_lane_external")}${i("avoid", "plan.legend_lane_avoid")}<span class="li"
                ><span class="lsw mk"></span>${this.tr("plan.lane_ready_by")}</span
              >`) : x}
      <span class="lpast">${this.tr("plan.legend_past")}</span>
    </div>`;
	}
	static {
		this.styles = [
			Nn,
			Pn,
			o`
      .ltoggle {
        align-self: flex-start;
        min-height: 32px;
        padding: 0 12px;
        border-radius: 999px;
        border: 1px solid var(--z-border);
        background: none;
        color: var(--z-muted);
        font: inherit;
        font-size: 13px;
        cursor: pointer;
      }
      .lbox {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px;
        border: 1px solid var(--z-border);
        border-radius: 12px;
      }
      .lbox .ltoggle {
        border: 0;
        padding: 0;
        min-height: 0;
        color: var(--z-text);
      }
      .lgroup {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 13px;
      }
      .lgroup .legend {
        font-size: 12px;
      }
      .lpast {
        font-size: 12px;
        color: var(--z-muted);
      }
      .lsw,
      .lsw.lb {
        position: static;
        display: inline-block;
        width: 14px;
        height: 12px;
      }
      .lsw.mk {
        width: 2px;
        background: var(--z-muted);
      }
      .chart.named {
        --gutter: 170px;
        padding-left: var(--gutter);
      }
      .chart.named .axis.left {
        left: calc(var(--gutter) - 52px);
      }
      .lanes {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin-top: 10px;
      }
      .lhead {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        justify-content: space-between;
        gap: 4px 12px;
        font-size: 14px;
      }
      .lhead b,
      .ltip {
        position: sticky;
        left: 0;
        align-self: flex-start;
      }
      .lhead span,
      .ltip {
        font-size: 12px;
        color: var(--z-muted);
      }
      .lane {
        display: grid;
        grid-template-columns: var(--gutter, 170px) 1fr;
        align-items: center;
        margin-left: calc(-1 * var(--gutter, 170px));
        min-height: 26px;
        padding: 0;
        border: 0;
        background: none;
        color: var(--z-text);
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .lane:focus-visible {
        outline: 2px solid var(--z-charge);
      }
      .lname {
        position: sticky;
        left: 0;
        z-index: 1;
        display: flex;
        align-items: center;
        gap: 6px;
        height: 100%;
        padding-right: 8px;
        background: var(--z-card);
        font-size: 12px;
        white-space: nowrap;
        overflow: hidden;
      }
      .lname svg {
        position: static;
        width: auto;
        height: auto;
      }
      .lname b {
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ltrack {
        position: relative;
        display: block;
        height: 22px;
        border-radius: 5px;
        background: var(--z-track);
      }
      .lane:hover .ltrack {
        outline: 1px solid var(--z-border);
      }
      .lopen {
        position: sticky;
        left: 0;
        align-self: flex-start;
        max-width: calc(100vw - 48px);
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px 12px;
        padding: 2px 0 6px;
        font-size: 12px;
        color: var(--z-muted);
        font-variant-numeric: tabular-nums;
      }
      .lplan {
        border: 0;
        background: none;
        padding: 0;
        font: inherit;
        color: var(--z-accent, #7fa7dc);
        font-weight: 600;
        cursor: pointer;
      }
      .range {
        white-space: nowrap;
      }
      .lb {
        position: absolute;
        top: 3px;
        bottom: 3px;
        box-sizing: border-box;
        border-radius: 5px;
      }
      .lb.planned,
      .lb.running {
        background: var(--k);
      }
      .lb.shadow {
        border: 1.5px solid var(--k);
      }
      .lb.external {
        border: 1.5px dashed var(--k);
      }
      .lb.avoid {
        border: 1px solid var(--k);
        background: repeating-linear-gradient(135deg, var(--k) 0 4px, transparent 4px 8px);
      }
      .lmark {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 2px;
        background: var(--z-muted);
      }
      .lnow {
        position: absolute;
        top: -2px;
        bottom: -2px;
        width: 2px;
        background: var(--z-text);
      }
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
        flex: 1 1 180px;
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
        .chart.named {
          --gutter: 116px;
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
I([C({ attribute: !1 })], H.prototype, "view", void 0), I([C({ attribute: !1 })], H.prototype, "uiLang", void 0), I([C()], H.prototype, "locale", void 0), I([C()], H.prototype, "timeZone", void 0), I([C({ type: Boolean })], H.prototype, "narrow", void 0), I([C({ attribute: !1 })], H.prototype, "runs", void 0), I([C({ attribute: !1 })], H.prototype, "devices", void 0), I([C({
	type: Boolean,
	reflect: !0
})], H.prototype, "dark", void 0), I([C({ attribute: !1 })], H.prototype, "lanes", void 0), I([C({ attribute: !1 })], H.prototype, "planned", void 0), I([C({ type: Boolean })], H.prototype, "embedded", void 0), I([C({ attribute: !1 })], H.prototype, "opts", void 0), I([C({ attribute: !1 })], H.prototype, "period", void 0), I([w()], H.prototype, "sel", void 0), I([w()], H.prototype, "fcInfo", void 0), I([w()], H.prototype, "legendOpen", void 0), I([w()], H.prototype, "openLane", void 0), H = I([k("zephyr-control-prices-plan")], H);
async function Hn(e) {
	if (!e.callWS) return { kind: "unsupported" };
	try {
		let t = await e.callWS({ type: "zephyr_control/plan_view" });
		return t && Array.isArray(t.quarters) ? {
			kind: "ok",
			view: t,
			at: Date.now()
		} : { kind: "unknown" };
	} catch (e) {
		return Ge(e) === "unknown_command" ? { kind: "unsupported" } : { kind: "unknown" };
	}
}
function Un(e) {
	let t = e?.plan_view;
	return t && Array.isArray(t.quarters) ? t : null;
}
var Wn = /* @__PURE__ */ new WeakMap();
function Gn(e, t) {
	let n = Wn.get(e);
	if (n) return n;
	let r = new Set(fn(e.quarters, t).slice(0, 2)), i = e.quarters.filter((e) => r.has(V(e.start, t))), a = i.length === e.quarters.length ? e : {
		...e,
		quarters: i,
		blocks: (e.blocks ?? []).filter((e) => r.has(V(e.start, t)))
	};
	return Wn.set(e, a), a;
}
// src/zephyr/device-lanes.ts
var Kn = {
	washer: "washer",
	washer_dryer: "washer",
	dishwasher: "dishwasher",
	dryer: "dryer",
	dryer_heat_pump: "dryer",
	dryer_condenser: "dryer"
};
function qn(e, t) {
	if (!t) return null;
	let n = /^(\d{1,2}):(\d{2})$/.exec(t);
	if (!n) return Number.isNaN(Date.parse(t)) ? null : t;
	let r = Date.parse(e);
	if (Number.isNaN(r)) return null;
	let i = new Date(r);
	return i.setHours(Number(n[1]), Number(n[2]), 0, 0), i.getTime() < r && i.setDate(i.getDate() + 1), i.toISOString();
}
function U(e) {
	if (!e.start || !e.end) return !1;
	let t = Date.parse(e.start), n = Date.parse(e.end);
	return !Number.isNaN(t) && !Number.isNaN(n) && n > t;
}
function Jn(e) {
	let t = [];
	for (let n of [...e].sort((e, t) => Date.parse(e.start) - Date.parse(t.start))) {
		let e = t[t.length - 1];
		e && e.kind === n.kind && Date.parse(n.start) <= Date.parse(e.end) ? Date.parse(n.end) > Date.parse(e.end) && (e.end = n.end) : t.push({ ...n });
	}
	return t;
}
function Yn(e, t) {
	return e.find((e) => t.includes(e.kind)) ?? null;
}
function Xn(e, t) {
	let n = [], r = "nothing", i = t.state === "shadow" || t.mode === "shadow";
	if (t.state === "running" || t.state === "starting") {
		let i = {
			start: t.started_at ?? e.now,
			end: t.planned_finish
		};
		U(i) && n.push({
			...i,
			kind: "running"
		}), r = "running";
	} else if ([
		"planned",
		"waiting",
		"shadow"
	].includes(t.state)) {
		let e = {
			start: t.planned_start,
			end: t.planned_finish
		};
		U(e) && n.push({
			...e,
			kind: i ? "shadow" : "planned"
		}), n.length && (r = i ? "shadow" : "plan");
	}
	let a = Yn(n, [
		"running",
		"planned",
		"shadow"
	]), o = {
		start: t.window_start,
		end: t.window_end
	};
	return {
		id: t.id,
		name: t.name,
		kind: Kn[t.kind ?? ""] ?? "washer",
		blocks: n,
		note: r,
		start: a?.start ?? null,
		end: a?.end ?? null,
		cost: r === "plan" || r === "shadow" ? t.cost_eur : null,
		saving: r === "plan" ? Bt(t) : null,
		readyBy: r === "plan" || r === "shadow" ? qn(e.now, t.done_by) : null,
		plannable: !0,
		until: n.length && U(o) ? o.end : null
	};
}
function Zn(e, t) {
	let n = [], r = "nothing";
	if (t.control === "external") {
		let e = t.external_window;
		e && U(e) && n.push({
			start: e.start,
			end: e.end,
			kind: "external"
		}), n.length && (r = "external");
	} else if (t.mode !== "off") {
		let i = !!t.shadow, a = Date.parse(e.now);
		for (let e of t.blocks) {
			if (!U(e)) continue;
			let r = Date.parse(e.start) <= a && Date.parse(e.end) > a;
			n.push({
				start: e.start,
				end: e.end,
				kind: i ? "shadow" : r && t.state === "charging" ? "running" : "planned"
			});
		}
		n = Jn(n), n.length && (r = i ? "shadow" : n[0].kind === "running" ? "running" : "plan");
	}
	let i = n[0] ?? null;
	return {
		id: t.id,
		name: t.car?.name ?? t.name,
		kind: "charger",
		blocks: n,
		note: r,
		start: i?.start ?? null,
		end: i?.end ?? null,
		cost: r === "plan" || r === "running" ? t.cost_eur : null,
		saving: null,
		readyBy: n.length ? qn(e.now, t.ready_by) : null,
		plannable: !1,
		until: null
	};
}
function Qn(e) {
	let t = Jn((e.blocks ?? []).filter(U).map((e) => ({
		start: e.start,
		end: e.end,
		kind: "external"
	})));
	return {
		id: e.id,
		name: e.name,
		kind: "charger",
		blocks: t,
		note: t.length ? "external" : "nothing",
		start: t[0]?.start ?? null,
		end: t[0]?.end ?? null,
		cost: null,
		saving: null,
		readyBy: null,
		plannable: !1,
		until: null
	};
}
function $n(e, t) {
	let n = [], r = t.mode === "shadow" || t.state === "shadow", i = Date.parse(e.now);
	if (t.mode !== "off") for (let e of t.blocks ?? []) {
		if (!U(e)) continue;
		let a = Date.parse(e.start) <= i && Date.parse(e.end) > i;
		n.push({
			start: e.start,
			end: e.end,
			kind: r ? "shadow" : a && t.state === "boosting" ? "running" : "planned"
		});
	}
	for (let e of t.avoid ? t.avoid_blocks ?? [] : []) U(e) && n.push({
		start: e.start,
		end: e.end,
		kind: "avoid"
	});
	let a = Jn(n), o = Yn(a, [
		"running",
		"planned",
		"shadow"
	]), s = Yn(a, ["avoid"]), c = o && (!s || Date.parse(o.start) <= Date.parse(s.start)) ? o : s, l = c ? c.kind === "avoid" ? "avoid" : c.kind === "shadow" ? "shadow" : c.kind === "running" ? "running" : "plan" : "nothing";
	return {
		id: t.id,
		name: t.name,
		kind: t.kind === "heat_pump" || t.kind === "boiler" ? t.kind : "airco",
		blocks: a,
		note: l,
		start: c?.start ?? null,
		end: c?.end ?? null,
		cost: l === "plan" || l === "running" ? t.cost_eur ?? null : null,
		saving: null,
		readyBy: null,
		plannable: !1,
		until: null
	};
}
function er(e) {
	let t = [];
	for (let n of e.appliances) t.push(Xn(e, n));
	for (let n of e.chargers ?? []) t.push(Zn(e, n));
	for (let n of e.evcc ?? []) t.push(Qn(n));
	for (let n of e.climates ?? []) {
		let r = $n(e, n);
		(r.blocks.length || n.mode !== "off" || n.avoid) && t.push(r);
	}
	return t;
}
function tr(e) {
	let t = e.map((e) => e.cost).filter((e) => e != null);
	if (!t.length) return null;
	let n = e.map((e) => e.saving).filter((e) => e != null).reduce((e, t) => e + t, 0);
	return {
		cost: t.reduce((e, t) => e + t, 0),
		saving: n > .005 ? n : null
	};
}
// src/appliances.ts
function nr(e) {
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
function rr(e) {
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
function ir(e, t) {
	if (!e) return null;
	let n = Date.parse(e);
	return Number.isNaN(n) || n <= t ? null : Math.ceil((n - t) / 6e4);
}
var ar = /* @__PURE__ */ new Set([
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
function or(e) {
	if (!e) return null;
	let t = e.split(":").map((e) => e.trim());
	for (let e of t.reverse()) if (ar.has(e)) return e;
	return null;
}
// src/time-field.ts
function sr(e) {
	let t = e.trim();
	if (!t) return "";
	let n = /^(\d{1,2})(?:[:.h ]?(\d{2}))?(?::\d{2})?$/.exec(t) ?? /^(\d{1,2})[:.](\d)$/.exec(t);
	if (!n) return null;
	let r = Number(n[1]), i = Number(n[2] ?? "0");
	return r > 23 || i > 59 ? null : `${String(r).padStart(2, "0")}:${String(i).padStart(2, "0")}`;
}
function cr(e) {
	return !String(e).toLowerCase().startsWith("en");
}
function lr(e, t, n, r = {}) {
	return cr(e) ? y`<input
    type="text"
    class="time24"
    style="width: 7ch; text-align: center; font-variant-numeric: tabular-nums"
    inputmode="numeric"
    autocomplete="off"
    maxlength="5"
    placeholder="uu:mm"
    name=${r.name ?? ""}
    ?required=${!!r.required}
    .value=${t}
    @change=${(e) => {
		let t = e.target, i = sr(t.value);
		i === null ? (t.setCustomValidity(r.invalid ?? "Gebruik uu:mm, bijvoorbeeld 07:30 of 23:00."), t.reportValidity()) : (t.setCustomValidity(""), t.value = i, n(i));
	}}
  />` : y`<input
      type="time"
      name=${r.name ?? ""}
      ?required=${!!r.required}
      .value=${t}
      @change=${(e) => n(e.target.value)}
    />`;
}
// src/dialog.ts
var W = class extends S {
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
				this.preview = Ge(t) === "preview_unsupported" ? { kind: "none" } : {
					kind: "error",
					text: T(t)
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
			this.error = M(this.language, "failed", { error: T(e) });
		} finally {
			this.busy = !1;
		}
	}
	extra(e) {
		let t = rr(e.state).filter((e) => e !== "plan");
		return t.length ? y`<div class="extra">
      ${t.map((e) => y`<button
          class=${e === "cancel" ? "danger" : "plain"}
          ?disabled=${this.busy}
          @click=${() => void this.act(e)}
        >
          ${M(this.language, e === "cancel" ? "dialog.clear_plan" : `button.${e}`)}
        </button>`)}
    </div>` : x;
	}
	async act(e) {
		this.busy = !0, this.error = "";
		try {
			await this.hass.callWS({
				type: `zephyr_control/${e}`,
				appliance_id: this.appliance?.id ?? ""
			}), this.close();
		} catch (e) {
			this.error = M(this.language, "failed", { error: T(e) });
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
		return F(this.hass, this.language);
	}
	render() {
		let e = this.language, t = this.appliance;
		return t ? y`
      <div class="scrim" @click=${this.close}></div>
      <div class="box" role="dialog" aria-modal="true" aria-labelledby="title">
        <h2 id="title">${M(e, "dialog.title", { name: t.name })}</h2>
        <div class="two">
          <label
            >${M(e, "dialog.earliest")}
            ${lr(e, this.earliest, (e) => {
			this.earliest = e, this.ask();
		})}${this.earliest ? x : y`<span class="hint">${M(e, "dialog.earliest_hint")}</span>`}</label
          >
          <label
            >${M(e, "dialog.done_by")}
            ${lr(e, this.doneBy, (e) => {
			this.doneBy = e, this.ask();
		})}${this.doneBy ? x : y`<span class="hint">${M(e, "dialog.done_by_hint")}</span>`}</label
          >
        </div>
        <label
          >${M(e, "dialog.runs")}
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
		].map((n) => y`<option value=${n} ?selected=${n === this.runs}>
                  ${M(e, "dialog.run_n", { n })}${n === 1 ? this.learned(t) : ""}
                </option>`)}
          </select>
        </label>
        ${this.proposal()}
        ${this.error ? y`<div class="note bad">${this.error}</div>` : x}
        ${this.extra(t)}
        <div class="actions">
          <button class="quiet" @click=${this.close}>
            ${M(e, "dialog.cancel")}
          </button>
          <button class="main" ?disabled=${this.busy} @click=${this.plan}>
            ${this.planLabel()}
          </button>
        </div>
      </div>
    ` : y``;
	}
	learned(e) {
		let t = e.profile;
		if (!t) return "";
		let n = [];
		return t.duration_min !== null && n.push(M(this.language, "dialog.minutes", { n: t.duration_min })), t.energy_kwh !== null && n.push(M(this.language, "dialog.kwh", { n: lt(t.energy_kwh, this.locale, 1) })), n.length ? ` (${M(this.language, "dialog.learned", { what: n.join(", ") })})` : "";
	}
	planLabel() {
		let e = this.preview, t = e.kind === "ok" ? A(e.preview.start, this.locale) : null;
		return t ? M(this.language, "dialog.plan_at", { time: t }) : M(this.language, "dialog.plan");
	}
	proposal() {
		let e = this.language, t = this.preview;
		if (t.kind === "none") return x;
		if (t.kind === "asking") return y`<div class="proposal muted">${M(e, "dialog.asking")}</div>`;
		if (t.kind === "error") return y`<div class="note bad">${M(e, "failed", { error: t.text })}</div>`;
		let n = t.preview, r = A(n.start, this.locale), i = A(n.finish, this.locale), a = n.cost_eur !== null && n.cost_now_eur !== null && n.cost_now_eur > n.cost_eur ? n.cost_now_eur - n.cost_eur : null, o = [];
		return n.solar_share !== null && n.solar_share >= .05 && o.push(M(e, "dialog.solar", { pct: Math.round(n.solar_share * 100) })), a !== null && o.push(M(e, "dialog.cheaper", { amount: j(a, this.locale) })), y`<div class="proposal">
      <span class="muted small">${M(e, "dialog.proposal")}</span>
      <div class="stats">
        ${r ? ur(M(e, "label.start"), r) : x}
        ${i ? ur(M(e, "label.finish"), i) : x}
        ${n.cost_eur === null ? x : ur(M(e, "label.cost"), j(n.cost_eur, this.locale))}
      </div>
      ${!n.reachable && this.doneBy ? y`<span class="warn-text"
            >${M(e, "dialog.unreachable", { time: this.doneBy })}</span
          >` : o.length ? y`<span class="good-text">${o.join("; ")}.</span>` : x}
    </div>`;
	}
	static {
		this.styles = [P, o`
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
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
      }
      .extra {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        padding-top: 12px;
        border-top: 1px solid var(--z-border);
      }
      button.plain,
      button.danger {
        background: none;
        border: 1px solid var(--z-border);
        color: var(--z-text);
      }
      button.danger {
        color: var(--z-bad-text);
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
I([C({ attribute: !1 })], W.prototype, "hass", void 0), I([C({ attribute: !1 })], W.prototype, "appliance", void 0), I([C({ attribute: !1 })], W.prototype, "language", void 0), I([C({
	type: Boolean,
	reflect: !0
})], W.prototype, "dark", void 0), I([w()], W.prototype, "earliest", void 0), I([w()], W.prototype, "doneBy", void 0), I([w()], W.prototype, "runs", void 0), I([w()], W.prototype, "preview", void 0), I([w()], W.prototype, "busy", void 0), I([w()], W.prototype, "error", void 0), W = I([k("zephyr-control-plan-dialog")], W);
function ur(e, t) {
	return y`<div class="stat">
    <span class="muted small">${e}</span><span class="value">${t}</span>
  </div>`;
}
var dr = 6e4;
function fr(e, t) {
	if (!e) return !0;
	if (e.kind === "asking" || e.kind === "none") return !1;
	if (t - e.at >= 9e5) return !0;
	if (e.kind === "error") return !1;
	let n = e.preview.start ? Date.parse(e.preview.start) : NaN;
	return !Number.isNaN(n) && n <= t && t - e.at >= 3e5;
}
function pr(e) {
	return e.filter((e) => (e.mode === "control" || e.mode === "shadow") && (e.state === "idle" || e.state === "done"));
}
var G = class extends S {
	constructor(...e) {
		super(...e), this.language = "en", this.appliances = [], this.dark = !1, this.proposals = /* @__PURE__ */ new Map(), this.busy = "", this.error = "", this.asking = /* @__PURE__ */ new Set();
	}
	get locale() {
		return F(this.hass, this.language);
	}
	connectedCallback() {
		super.connectedCallback(), this.timer = window.setInterval(() => this.refresh(), dr);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), window.clearInterval(this.timer);
	}
	updated(e) {
		(e.has("appliances") || e.has("hass") && !e.get("hass")) && this.refresh();
	}
	set(e, t) {
		let n = new Map(this.proposals);
		n.set(e, t), this.proposals = n;
	}
	refresh() {
		if (!this.hass?.callWS) return;
		let e = Date.now();
		for (let t of pr(this.appliances)) {
			let n = this.proposals.get(t.id);
			!this.asking.has(t.id) && fr(n, e) && (this.asking.add(t.id), n?.kind !== "ok" && this.set(t.id, { kind: "asking" }), this.hass.callWS({
				type: "zephyr_control/plan_preview",
				appliance_id: t.id,
				earliest: null,
				done_by: null,
				runs: 1
			}).finally(() => this.asking.delete(t.id)).then((e) => this.set(t.id, e ? {
				kind: "ok",
				preview: e,
				at: Date.now()
			} : { kind: "none" })).catch((e) => this.set(t.id, Ge(e) === "preview_unsupported" ? { kind: "none" } : {
				kind: "error",
				text: T(e),
				at: Date.now()
			})));
		}
	}
	async plan(e) {
		if (!this.hass?.callWS) return;
		this.busy = e.length > 1 ? "all" : e[0].id, this.error = "";
		let t = [];
		for (let n of e) try {
			await this.hass.callWS({
				type: "zephyr_control/plan",
				appliance_id: n.id,
				earliest: null,
				done_by: null,
				runs: 1
			});
		} catch (e) {
			t.push(`${n.name}: ${T(e)}`);
		}
		t.length && (this.error = M(this.language, "failed", { error: t.join("; ") })), this.busy = "";
	}
	other(e) {
		this.dispatchEvent(new CustomEvent("plan-appliance", {
			detail: { id: e.id },
			bubbles: !0,
			composed: !0
		}));
	}
	duration(e) {
		let t = Math.floor(e / 60), n = e % 60;
		return t ? M(this.language, "overview.hm", {
			h: t,
			m: n
		}) : M(this.language, "overview.m", { m: n });
	}
	async act(e, t) {
		if (this.hass?.callWS) {
			this.busy = e.id, this.error = "";
			try {
				await this.hass.callWS({
					type: `zephyr_control/${t}`,
					appliance_id: e.id
				});
			} catch (t) {
				this.error = M(this.language, "failed", { error: `${e.name}: ${T(t)}` });
			} finally {
				this.busy = "";
			}
		}
	}
	chip(e, t) {
		let n = t.mode === "shadow" && t.state !== "shadow", r = `${M(e, `state.${t.state}`)}${n && t.state === "planned" ? ` · ${M(e, "ready.plan_only")}` : ""}`;
		return y`<span class="chip ${t.state === "planned" && n ? "warn" : nr(t.state)}">${r}</span>`;
	}
	busyRow(e, t) {
		let n = this.locale, r = Date.now(), i = [], a = x;
		if (t.state === "running" || t.state === "starting") {
			let o = zt(t.planned_finish, r);
			t.planned_finish && i.push(M(e, "overview.ready_at", { time: A(t.planned_finish, n) ?? "" })), o !== null && i.push(M(e, "overview.left", { time: this.duration(o) }));
			let s = Rt(t, r);
			s !== null && (a = y`<div class="track"><div class="fill" style="width:${s}%"></div></div>`);
		} else {
			let o = t.planned_start ?? t.window_start, s = t.planned_finish ?? t.window_end;
			o && s && i.push(`${A(o, n)} – ${A(s, n)}`), t.cost_eur !== null && i.push(j(t.cost_eur, n));
			let c = Bt(t);
			c !== null && i.push(M(e, "ready.saves", { value: j(c, n) })), t.done_by && i.push(M(e, "ready.ready_by", { time: t.done_by }));
			let l = or(t.reason);
			if (l && (t.state === "waiting" || t.state === "failed")) {
				let n = t.state === "waiting" ? ir(t.start_deadline, r) : null;
				a = y`<span class="reason ${t.state === "failed" ? "bad" : "warn"}"
          >${M(e, `reason.${l}`)}${n === null ? "" : ` ${M(e, "left", { minutes: n })}`}</span
        >`;
			}
		}
		let o = rr(t.state).filter((e) => e !== "start_now" || t.mode !== "shadow"), s = this.busy !== "";
		return y`<div class="row">
      ${N(t.kind, 32)}
      <div class="what">
        <span class="name"><b>${t.name}</b>${this.chip(e, t)}</span>
        ${i.length ? y`<span class="muted small">${i.join(" · ")}</span>` : x}
        ${a}
      </div>
      <div class="buttons">
        ${o.includes("start_now") ? y`<button ?disabled=${s} @click=${() => void this.act(t, "start_now")}>${M(e, "button.start_now")}</button>` : x}
        ${o.includes("cancel") ? y`<button class="quiet" ?disabled=${s} @click=${() => void this.act(t, "cancel")}>${M(e, "dialog.clear_plan")}</button>` : x}
        ${o.includes("plan") ? y`<button ?disabled=${s} @click=${() => this.other(t)}>${M(e, t.state === "planned" ? "ready.change" : "button.plan")}</button>` : x}
      </div>
    </div>`;
	}
	row(e, t) {
		if (!["idle", "done"].includes(t.state)) return this.busyRow(e, t);
		let n = this.proposals.get(t.id), r = this.locale, i, a = null;
		if (t.mode === "control" && t.start_unavailable) i = M(e, "ready.start_unavailable");
		else if (n?.kind === "ok" && n.preview.start) {
			a = A(n.preview.start, r);
			let o = [`${a} – ${A(n.preview.finish, r) ?? "?"}`];
			n.preview.cost_eur !== null && o.push(j(n.preview.cost_eur, r)), t.mode === "shadow" && o.push(M(e, "ready.plan_only")), i = M(e, "ready.proposal", { plan: o.join(" · ") });
		} else i = n?.kind === "error" ? M(e, "ready.no_proposal_why", { why: n.text }) : n?.kind === "none" || n?.kind === "ok" && !n.preview.start ? M(e, "ready.no_proposal") : M(e, "ready.asking");
		let o = this.busy !== "";
		return y`<div class="row">
      ${N(t.kind, 32)}
      <div class="what">
        <b>${t.name}</b>
        <span class="muted small">${i}</span>
      </div>
      <div class="buttons">
        ${a ? y`<button ?disabled=${o} @click=${() => this.other(t)}>${M(e, "ready.other")}</button>
              <button class="main" ?disabled=${o} @click=${() => void this.plan([t])}>
                ${M(e, "ready.plan_at", { time: a })}
              </button>` : y`<button class="main" ?disabled=${o} @click=${() => this.other(t)}>${M(e, "button.plan")}</button>`}
      </div>
    </div>`;
	}
	render() {
		let e = this.language;
		if (!this.appliances.length) return x;
		let t = pr(this.appliances).filter((e) => {
			let t = this.proposals.get(e.id);
			return t?.kind === "ok" && t.preview.start;
		}), n = t.map((e) => {
			let t = this.proposals.get(e.id);
			return t?.kind === "ok" ? t.preview.cost_eur : null;
		}), r = n.every((e) => e !== null) ? n.reduce((e, t) => e + (t ?? 0), 0) : null;
		return y`<section class="card">
      <div class="head">
        <h2>${M(e, "ready.title")}</h2>
        ${t.length > 1 ? y`<button class="main" ?disabled=${this.busy !== ""} @click=${() => void this.plan(t)}>
              ${r === null ? M(e, "ready.all") : M(e, "ready.all_cost", { cost: j(r, this.locale) })}
            </button>` : x}
      </div>
      ${this.appliances.map((t) => this.row(e, t))}
      ${this.error ? y`<div class="note bad">${this.error}</div>` : x}
    </section>`;
	}
	static {
		this.styles = [P, o`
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
        color: var(--z-text);
        font-family: var(--z-font);
      }
      .head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 12px;
        padding-bottom: 8px;
      }
      h2 {
        margin: 0;
        flex: 1;
        font-size: 17px;
        font-weight: 600;
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px 12px;
        padding: 10px 0;
        border-top: 1px solid var(--z-border);
      }
      .what {
        display: grid;
        gap: 2px;
        flex: 1 1 200px;
        min-width: 0;
      }
      .what b {
        font-weight: 600;
      }
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
        font-variant-numeric: tabular-nums;
      }
      .name {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
      }
      .chip {
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 12px;
        white-space: nowrap;
        background: var(--z-track);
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
      .track {
        height: 6px;
        max-width: 360px;
        margin-top: 4px;
        border-radius: 3px;
        background: var(--z-track);
      }
      .fill {
        height: 100%;
        border-radius: 3px;
        background: var(--z-ok);
      }
      .reason {
        margin-top: 4px;
        padding: 6px 10px;
        border-radius: 8px;
        font-size: 13px;
      }
      .reason.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .reason.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
      button.quiet {
        border: 0;
        background: none;
        color: var(--z-bad-text);
      }
      .buttons {
        display: flex;
        gap: 8px;
        margin-left: auto;
      }
      button {
        min-height: 40px;
        padding: 0 16px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        cursor: pointer;
        white-space: nowrap;
      }
      button.main {
        border: 0;
        background: var(--z-accent);
        color: var(--z-on-accent);
        font-weight: 600;
      }
      button:disabled {
        opacity: 0.6;
        cursor: default;
      }
      .note {
        margin-top: 6px;
        padding: 10px 12px;
        border-radius: 10px;
        font-size: 14px;
      }
      .note.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
    `];
	}
};
I([C({ attribute: !1 })], G.prototype, "hass", void 0), I([C({ attribute: !1 })], G.prototype, "language", void 0), I([C({ attribute: !1 })], G.prototype, "appliances", void 0), I([C({
	type: Boolean,
	reflect: !0
})], G.prototype, "dark", void 0), I([w()], G.prototype, "proposals", void 0), I([w()], G.prototype, "busy", void 0), I([w()], G.prototype, "error", void 0), G = I([k("zephyr-control-ready")], G);
// src/climate-rules.ts
var mr = [
	"plan",
	"solar",
	"shadow",
	"off"
];
function hr(e) {
	return e.reason === "assumed_state" ? {
		key: "climate.chip.assumed_state",
		tone: "warn"
	} : e.state === "avoiding" ? {
		key: e.lowered ? "climate.chip.lowering" : "climate.chip.avoiding",
		tone: "warn"
	} : e.reason === "left_off" ? {
		key: "climate.chip.left_off",
		tone: "warn"
	} : e.state === "boosting" ? e.control === "sg_ready" ? {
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
	} : e.reason === "boost_limit" ? {
		key: "climate.chip.boost_limit",
		tone: "neutral"
	} : e.state === "off" || e.mode === "off" ? {
		key: "climate.chip.off",
		tone: "neutral"
	} : e.reason === "device_off" ? {
		key: "climate.chip.device_off",
		tone: "neutral"
	} : e.state === "shadow" || e.shadow ? {
		key: "climate.chip.shadow",
		tone: "warn"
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
function gr(e) {
	if (e.state === "avoiding") return {
		key: e.lowered ? "climate.note.lowering" : "climate.note.avoiding",
		tone: "info"
	};
	if (e.reason === "left_off") return {
		key: "climate.note.left_off",
		tone: "warn"
	};
	if (e.reason === "kept_changing") return {
		key: "climate.note.kept_changing",
		tone: "warn"
	};
	if (e.reason === "set_back") return {
		key: "climate.note.set_back",
		tone: "info"
	};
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
		case "waiting_device": return {
			key: "climate.note.waiting_device",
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
		case "assumed_state": return {
			key: "climate.note.assumed_state",
			tone: "warn"
		};
		case "boost_limit": return {
			key: "climate.note.boost_limit",
			tone: "info"
		};
		case "water_cold": return {
			key: "climate.note.water_cold",
			tone: "info"
		};
		case "no_zephyr_avoid": return {
			key: "climate.note.no_zephyr_avoid",
			tone: "info"
		};
		case "too_cold": return {
			key: "climate.note.too_cold",
			tone: "info"
		};
		case "too_warm": return {
			key: "climate.note.too_warm",
			tone: "info"
		};
	}
	return e.mode === "solar" && e.state !== "boosting" ? {
		key: "climate.note.solar",
		tone: "info"
	} : null;
}
function _r(e, t) {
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
function vr(e) {
	return `climate.sg.${e}`;
}
function yr(e) {
	return typeof e.avoid == "boolean";
}
function br(e) {
	return e.state === "avoiding" && !e.lowered || e.reason === "left_off";
}
function xr(e) {
	return e.reason === "assumed_state";
}
// src/climate.ts
var Sr = "zephyr_control", Cr = (e) => e.charAt(0).toUpperCase() + e.slice(1);
function wr(e, t, n) {
	let r = Object.values(e.devices ?? {}).find((e) => (e.identifiers ?? []).some(([e, n]) => e === Sr && n === t));
	if (!r) return null;
	for (let t of Object.values(e.entities ?? {})) if (t.platform === Sr && t.device_id === r.id && t.translation_key === n) return t.entity_id;
	return null;
}
async function Tr(e, t, n) {
	try {
		await e.callWS({
			type: `${Sr}/climate_mode`,
			climate_id: t,
			mode: n
		});
	} catch (r) {
		if (Ge(r) !== "unknown_command") throw r;
		let i = wr(e, t, "boost_mode");
		if (!i) throw Error("boost_mode");
		await e.callService("select", "select_option", {
			entity_id: i,
			option: n
		});
	}
}
async function Er(e, t, n) {
	await e.callWS({
		type: `${Sr}/climate_avoid`,
		climate_id: t,
		avoid: n
	});
}
async function Dr(e, t) {
	await e.callWS({
		type: `${Sr}/climate_turn_on`,
		climate_id: t
	});
}
var K = class extends S {
	constructor(...e) {
		super(...e), this.language = "en", this.climate = null, this.now = "", this.dark = !1, this.busy = !1, this.error = "";
	}
	get locale() {
		return F(this.hass, this.language);
	}
	deg(e) {
		return e == null ? null : `${lt(e, this.locale, e % 1 ? 1 : 0)} °C`;
	}
	async act(e) {
		this.busy = !0, this.error = "";
		try {
			await e();
		} catch (e) {
			this.error = T(e);
		} finally {
			this.busy = !1;
		}
	}
	async mode(e) {
		if (!this.hass || !this.climate || e === this.climate.mode) return;
		let t = this.climate.id;
		await this.act(() => Tr(this.hass, t, e));
	}
	wasText(e) {
		let t = e.before_off;
		if (!t) return "";
		let n = `climate.hvac.${t.hvac}`, r = M(this.language, n), i = r === n ? t.hvac : r, a = this.deg(t.setpoint);
		return a ? `${i}, ${a}` : i;
	}
	render() {
		let e = this.climate;
		if (!e) return x;
		let t = this.language, n = hr(e), r = gr(e), i = _r(e, this.now || (/* @__PURE__ */ new Date()).toISOString()), a = [M(t, `climate.kind.${e.kind}`)];
		if (e.control === "sg_ready") a.push("SG-ready");
		else if (e.control === "switch") a.push(M(t, "climate.switch"));
		else if (e.hvac && e.hvac !== "off") {
			let n = `climate.hvac.${e.hvac}`, r = M(t, n);
			a.push(r === n ? e.hvac : r);
		}
		return e.ready_by && (e.state === "planned" || e.state === "boosting") && a.push(M(t, "climate.ready_by", { time: A(e.ready_by, this.locale) ?? "" })), y`<section class="card">
      <div class="head">
        ${N(e.kind)}
        <div class="title">
          <h3>${e.name}</h3>
          <span class="muted small">${a.join(" · ")}</span>
        </div>
        <span class="chip ${n.tone}">${M(t, n.key)}</span>
      </div>
      ${r ? y`<div class="note ${r.tone}">
            ${M(t, r.key, {
			limit: this.deg(e.setpoint) ?? "",
			n: e.sg_state ?? "",
			state: e.sg_state ? M(t, vr(e.sg_state)).toLowerCase() : "",
			until: A(e.blocked_until ?? e.avoid_until ?? null, this.locale) ?? "",
			since: A(e.left_off_since ?? null, this.locale) ?? "",
			min: e.avoid_limits?.min_temp == null ? "" : this.deg(e.avoid_limits.min_temp) ?? "",
			max: e.avoid_limits?.max_temp == null ? "" : this.deg(e.avoid_limits.max_temp) ?? "",
			to: this.deg(e.lowered?.written ?? null) ?? "",
			from: this.deg(e.lowered?.setpoint ?? null) ?? "",
			max_boosts: e.max_boosts ?? "",
			water_min: e.water_min == null ? "" : this.deg(e.water_min) ?? ""
		})}
          </div>` : x}
      ${xr(e) ? y`<span class="muted small">${M(t, "climate.assumed_hint")}</span>` : br(e) ? this.offBody(e) : this.body(e, i)}
      ${e.shadow ? this.would(e, i) : x}
      ${yr(e) && !xr(e) ? this.avoidRow(e) : x}
      <div class="modes" ?hidden=${xr(e)} role="group" aria-label=${M(t, "climate.modes")}>
        ${mr.map((n) => y`<button
            class="mode ${n === e.mode ? "on" : ""}"
            aria-pressed=${n === e.mode ? "true" : "false"}
            ?disabled=${this.busy}
            @click=${() => this.mode(n)}
          >
            ${M(t, `climate.mode.${n}`)}
          </button>`)}
      </div>
      ${this.error ? y`<div class="note bad">${M(t, "failed", { error: this.error })}</div>` : x}
      ${xr(e) ? x : this.stats(e, i)}
    </section>`;
	}
	would(e, t) {
		let n = this.language, r = this.locale, i = Date.parse(this.now || (/* @__PURE__ */ new Date()).toISOString()), a = e.avoid ? (e.avoid_blocks ?? []).find((e) => Date.parse(e.end) > i) : void 0, o = M(n, "shadow_mode.would");
		if (a && Date.parse(a.start) <= i) return at(o, M(n, "shadow_mode.would_off", { time: A(a.end, r) ?? "" }));
		if (t?.now) {
			let i = e.boost_setpoint == null ? null : this.deg(e.boost_setpoint);
			return at(o, i ? M(n, "shadow_mode.would_boost_to", {
				temp: i,
				time: A(t.end, r) ?? ""
			}) : M(n, "shadow_mode.would_boost", { time: A(t.end, r) ?? "" }));
		}
		return t ? at(M(n, "shadow_mode.would_later"), M(n, "shadow_mode.would_boost_at", { time: A(t.start, r) ?? "" })) : a ? at(M(n, "shadow_mode.would_later"), M(n, "shadow_mode.would_off_at", {
			from: A(a.start, r) ?? "",
			to: A(a.end, r) ?? ""
		})) : x;
	}
	offBody(e) {
		let t = this.language, n = this.wasText(e), r = this.deg(e.current_temperature);
		return y`<div class="temps">
        ${r ? y`<div class="temp">
              <span class="muted small">${M(t, "climate.room_now")}</span>
              <span class="big">${r}</span>
            </div>` : x}
        <div class="temp">
          <span class="muted small">${Cr(M(t, `climate.kind.${e.kind}`))}</span>
          <span class="big"
            >${M(t, "climate.off")}${n ? y` <span class="muted small plain">${M(t, "climate.was", { before: n })}</span>` : x}</span
          >
        </div>
      </div>
      ${e.reason === "left_off" ? y`<div class="again">
            <button class="main" ?disabled=${this.busy} @click=${() => this.act(() => Dr(this.hass, e.id))}>
              ${n ? M(t, "climate.turn_on_as", { before: n }) : M(t, "climate.turn_on")}
            </button>
            <span class="muted small">${M(t, "climate.turn_on_you")}</span>
          </div>` : x}`;
	}
	curve(e) {
		let t = this.language, n = (e) => e == null ? "" : `${e > 0 ? "+" : e < 0 ? "−" : ""}${lt(Math.abs(e), this.locale, e % 1 ? 1 : 0)} K`, r = e.base != null && e.now != null && e.now !== e.base;
		return y`<div class="temp">
      <span class="muted small">${M(t, "climate.curve")}</span>
      <span class="row"
        >${r ? y`<span class="big">${n(e.base)}</span><span class="muted" aria-hidden="true">→</span
              ><span class="big good">${n(e.now)}</span
              ><span class="muted small"
                >${e.max == null ? M(t, "climate.boost") : M(t, "climate.curve_boost_max", { max: n(e.max) })}</span
              >` : y`<span class="big">${n(e.now)}</span>`}</span
      >
    </div>`;
	}
	avoidRow(e) {
		let t = this.language, n = e.avoid_limits, r = [];
		return n && (r.push(M(t, "climate.avoid_block", { min: n.block_min })), r.push(M(t, "climate.avoid_day", { hours: lt(n.day_min / 60, this.locale, n.day_min % 60 ? 1 : 0) })), e.hvac === "cool" && n.max_temp != null ? r.push(M(t, "climate.avoid_max", { temp: this.deg(n.max_temp) ?? "" })) : n.min_temp != null && r.push(M(t, "climate.avoid_min", { temp: this.deg(n.min_temp) ?? "" }))), y`<label class="avoid">
      <input
        type="checkbox"
        role="switch"
        .checked=${!!e.avoid}
        ?disabled=${this.busy}
        @change=${(t) => {
			let n = t.target.checked;
			this.act(() => Er(this.hass, e.id, n));
		}}
      />
      <span class="avoid-text">
        <b
          >${e.avoid_action === "lower" && e.avoid_lower != null ? M(t, e.hvac === "cool" ? "climate.avoid_raise" : "climate.avoid_lower", { deg: lt(e.avoid_lower, this.locale, e.avoid_lower % 1 ? 1 : 0) }) : M(t, "climate.avoid_off")}</b
        >
        ${r.length ? y`<span class="muted small">${r.join(" · ")}</span>` : x}
      </span>
    </label>`;
	}
	body(e, t) {
		let n = this.language;
		if (e.control === "sg_ready") return e.sg_state ? y`<div class="sg" role="list">
        ${[
			1,
			2,
			3,
			4
		].map((t) => y`<div role="listitem" class="sg-row ${t === e.sg_state ? "on" : ""}" aria-current=${t === e.sg_state ? "true" : "false"}>
            <span class="sg-n">${t}</span>${M(n, vr(t))}
          </div>`)}
      </div>` : x;
		if (e.control === "switch") {
			if (e.switch_on === null) return x;
			let r = e.switch_on && e.state === "boosting" && t?.now ? A(t.end, this.locale) : null;
			return y`<div class="temp">
        <span class="muted small">${M(n, "climate.switch_label")}</span>
        <span class="big"
          >${M(n, e.switch_on ? "climate.on" : "climate.off")}${r ? y` <span class="muted small plain">${M(n, "climate.until_by_control", { time: r })}</span>` : x}</span
        >
      </div>`;
		}
		let r = e.control === "water_heater", i = this.deg(e.current_temperature), a = e.lowered && e.lowered.written != null, o = a ? this.deg(e.lowered.setpoint) : this.deg(e.state === "boosting" && e.base_setpoint !== null ? e.base_setpoint : e.setpoint), s = a ? this.deg(e.lowered.written) : e.state === "boosting" ? this.deg(e.boost_setpoint) : null, c = e.curve_offset;
		return !i && !o && !c ? x : y`<div class="temps">
      ${i ? y`<div class="temp">
            <span class="muted small">${M(n, r ? "climate.water_now" : "climate.now")}</span>
            <span class="big">${i}</span>
          </div>` : x}
      ${o ? y`<div class="temp">
            <span class="muted small">${M(n, r ? "climate.target" : "climate.setpoint")}</span>
            <span class="row"
              ><span class="big">${o}</span>${s ? y`<span class="muted" aria-hidden="true">→</span><span class="big ${a ? "warn" : "good"}">${s}</span
                    ><span class="muted small"
                      >${a ? M(n, "climate.until", { time: A(e.avoid_until ?? null, this.locale) ?? "" }) : M(n, "climate.boost")}</span
                    >` : x}</span
            >
          </div>` : x}
      ${c && c.now != null ? this.curve(c) : x}
    </div>`;
	}
	stats(e, t) {
		let n = this.language, r = this.locale, i = [], a = D(e.planned_kwh ?? e.boost_kwh, r);
		a && e.mode !== "off" && i.push([M(n, "climate.boost_today"), a]), t && !t.now && i.push([M(n, "climate.next"), `${A(t.start, r)} – ${A(t.end, r)}`]), e.cost_eur !== null && e.cost_eur !== void 0 && i.push([M(n, "label.cost"), j(e.cost_eur, r)]), e.max_boosts != null && i.push([M(n, "climate.boosts"), M(n, "climate.boosts_of", {
			n: e.boosts_today ?? 0,
			max: e.max_boosts
		})]);
		let o = e.avoid ? e.avoid_blocks ?? [] : [];
		return o.length && i.push([M(n, "climate.off_blocks"), o.map((e) => `${A(e.start, r)} – ${A(e.end, r)}`).join(", ")]), e.avoid && e.avoid_saving_eur != null && e.avoid_saving_eur > 0 && i.push([M(n, "climate.saves"), j(e.avoid_saving_eur, r)]), i.length ? y`<div class="stats">
      ${i.map(([e, t]) => y`<div class="stat"><span class="muted small">${e}</span><span class="value">${t}</span></div>`)}
    </div>` : x;
	}
	static {
		this.styles = [
			ot,
			P,
			o`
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
      .warn {
        color: var(--z-warn-text);
      }
      .again {
        display: grid;
        gap: 6px;
        justify-items: start;
      }
      button.main {
        min-height: 44px;
        padding: 0 16px;
        border-radius: 10px;
        border: 0;
        background: var(--z-accent);
        color: var(--z-on-accent);
        font: inherit;
        font-weight: 600;
        cursor: pointer;
      }
      .avoid {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-bg);
        cursor: pointer;
      }
      .avoid input {
        appearance: none;
        flex: none;
        width: 40px;
        height: 24px;
        margin: 0;
        border-radius: 999px;
        background: var(--z-track);
        position: relative;
        cursor: pointer;
      }
      .avoid input::after {
        content: "";
        position: absolute;
        top: 3px;
        left: 3px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #fff;
        transition: left 0.15s;
      }
      .avoid input:checked {
        background: var(--z-accent);
      }
      .avoid input:checked::after {
        left: 19px;
      }
      .avoid input:focus-visible {
        outline: 2px solid var(--z-accent);
        outline-offset: 2px;
      }
      .avoid-text {
        display: grid;
        gap: 2px;
        font-size: 14px;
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
      [hidden] {
        display: none !important;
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
    `
		];
	}
};
I([C({ attribute: !1 })], K.prototype, "hass", void 0), I([C({ attribute: !1 })], K.prototype, "language", void 0), I([C({ attribute: !1 })], K.prototype, "climate", void 0), I([C({ attribute: !1 })], K.prototype, "now", void 0), I([C({
	type: Boolean,
	reflect: !0
})], K.prototype, "dark", void 0), I([w()], K.prototype, "busy", void 0), I([w()], K.prototype, "error", void 0), K = I([k("zephyr-control-climate")], K);
// src/climate-list.ts
var Or = "zephyr_control";
function kr(e) {
	return e.kind === "airco" && e.control === "climate" && !xr(e);
}
function Ar(e, t) {
	let n = e.season;
	if (n === "winter" || n === "summer") return n;
	let r = new Date(t).getMonth() + 1;
	return r >= 10 || r <= 3 ? "winter" : "summer";
}
function jr(e, t, n) {
	let r = On(e, t), i = Date.parse(n), a = [];
	for (let t of e) {
		let e = Date.parse(t.start), n = e + 9e5;
		if (n <= i || r.get(t.start)?.band !== "dear") continue;
		let o = new Date(n).toISOString(), s = a[a.length - 1];
		s && Date.parse(s.end) === e ? s.end = o : a.push({
			start: t.start,
			end: o
		});
	}
	return a;
}
var Mr = (e) => e.off_at, Nr = (e) => e.next_off, q = class extends S {
	constructor(...e) {
		super(...e), this.language = "en", this.climates = [], this.now = "", this.dear = [], this.dark = !1, this.open = null, this.draft = null, this.busy = !1, this.error = null;
	}
	get locale() {
		return F(this.hass, this.language);
	}
	deg(e) {
		return e == null ? null : `${lt(e, this.locale, e % 1 ? 1 : 0)} °C`;
	}
	on(e) {
		return !!e.hvac && e.hvac !== "off";
	}
	blocksOf(e) {
		return e.dear_blocks ?? this.dear;
	}
	span(e) {
		return `${A(e.start, this.locale) ?? ""} – ${A(e.end, this.locale, Date.parse(e.start)) ?? ""}`;
	}
	rulesText(e) {
		let t = this.language, n = [], r = Ar(e, this.now || (/* @__PURE__ */ new Date()).toISOString()) === "winter", i = Mr(e);
		if (i && n.push(M(t, "climate_rows.off_at_short", { time: i })), r && e.avoid) {
			let r = this.blocksOf(e)[0];
			n.push(r ? M(t, "climate_rows.dear_short_at", { span: this.span(r) }) : M(t, "climate_rows.dear_short"));
		}
		return e.mode === "solar" ? n.push(M(t, "climate_rows.solar_short")) : e.mode === "plan" ? n.push(M(t, "climate.mode.plan").toLowerCase()) : e.mode === "shadow" && n.push(M(t, "climate.mode.shadow").toLowerCase()), n.length ? n.join(" · ") : M(t, "climate_rows.no_rules");
	}
	chip(e) {
		let t = this.language, n = hr(e);
		if ([
			"climate.chip.avoiding",
			"climate.chip.left_off",
			"climate.chip.lowering",
			"climate.chip.boosting",
			"climate.chip.blocked",
			"climate.chip.other_captain"
		].includes(n.key)) return {
			text: M(t, n.key),
			tone: n.tone
		};
		if (!this.on(e)) return {
			text: M(t, "climate.chip.off"),
			tone: "neutral"
		};
		let r = Nr(e);
		return r?.at ? {
			text: M(t, "climate_rows.on_until", { time: A(r.at, this.locale) ?? "" }),
			tone: "good"
		} : {
			text: M(t, "climate.chip.on"),
			tone: "good"
		};
	}
	row(e) {
		let t = this.language, n = this.chip(e), r = this.deg(e.current_temperature), i = this.on(e) ? this.deg(e.setpoint) : null;
		return y`<div class="row">
      ${N(e.kind, 32)}
      <div class="what">
        <b>${e.name}</b>
        <span class="muted small">${this.rulesText(e)}</span>
      </div>
      <div class="temps">
        ${r ? y`<span class="big">${r}</span>` : x}
        ${i ? y`<span class="muted">→ ${i}</span>` : x}
      </div>
      <span class="chip ${n.tone}">${n.text}</span>
      ${br(e) ? y`<button class="main" ?disabled=${this.busy} @click=${() => void this.run(e.id, () => Dr(this.hass, e.id))}>
            ${M(t, "climate.turn_on")}
          </button>` : x}
      <button @click=${() => this.edit(e)}>${M(t, "climate_rows.rules")}</button>
      ${this.error?.id === e.id ? y`<div class="note bad">${M(t, "failed", { error: this.error.text })}</div>` : x}
    </div>`;
	}
	edit(e) {
		let t = Mr(e);
		this.draft = {
			offAt: t ?? "23:00",
			offAtOn: !!t,
			avoid: !!e.avoid,
			solar: e.mode === "solar"
		}, this.open = e.id;
	}
	async run(e, t) {
		this.busy = !0, this.error = null;
		try {
			return await t(), !0;
		} catch (t) {
			return this.error = {
				id: e,
				text: T(t)
			}, !1;
		} finally {
			this.busy = !1;
		}
	}
	async save(e) {
		let t = this.draft;
		if (!t || !this.hass) return;
		let n = this.hass;
		await this.run(e.id, async () => {
			Mr(e) === void 0 ? (yr(e) && t.avoid !== !!e.avoid && await Er(n, e.id, t.avoid), t.solar !== (e.mode === "solar") && await Tr(n, e.id, t.solar ? "solar" : "off")) : await n.callWS({
				type: `${Or}/climate_rules`,
				climate_id: e.id,
				off_at: t.offAtOn ? t.offAt : null,
				...yr(e) ? { avoid: t.avoid } : {},
				solar: t.solar
			});
		}) && this.close();
	}
	close() {
		this.open = null, this.draft = null;
	}
	toggle(e, t) {
		return y`<button
      class="toggle ${e ? "on" : ""}"
      role="switch"
      aria-checked=${e ? "true" : "false"}
      @click=${() => t(!e)}
    ><span></span></button>`;
	}
	rule(e, t, n, r) {
		return y`<div class="rule">
      ${this.toggle(e, t)}
      <div class="rtext"><span class="rtitle">${n}</span><span class="muted small">${r}</span></div>
    </div>`;
	}
	dialog(e) {
		let t = this.language, n = this.draft, r = (e) => this.draft = {
			...n,
			...e
		}, i = this.deg(e.avoid_limits?.min_temp ?? 19), a = Ar(e, this.now || (/* @__PURE__ */ new Date()).toISOString()) === "winter", o = y`<span class="season">${M(t, "climate_rows.winter")}</span>
      ${Mr(e) === void 0 ? x : this.rule(n.offAtOn, (e) => r({ offAtOn: e }), y`${M(t, "climate_rows.off_at")}
              ${lr(t, n.offAt ?? "23:00", (e) => r({
			offAt: e || null,
			offAtOn: !0
		}))}`, M(t, "climate_rows.off_at_sub"))}
      ${yr(e) ? this.rule(n.avoid, (e) => r({ avoid: e }), M(t, "climate_rows.dear"), M(t, "climate_rows.dear_sub", { min: i ?? "" })) : x}`, s = y`<span class="season">${M(t, "climate_rows.summer")}</span>
      ${this.rule(n.solar, (e) => r({ solar: e }), `☀ ${M(t, "climate_rows.solar")}`, M(t, "climate_rows.solar_sub"))}`;
		return y`<div class="scrim" @click=${() => this.close()}></div>
      <div class="box" role="dialog" aria-modal="true" aria-labelledby="rules-title">
        <h2 id="rules-title">${M(t, "climate_rows.title", { name: e.name })}</h2>
        ${a ? y`${o}${s}` : y`${s}${o}`}
        <span class="season">${M(t, "climate_rows.plan")}</span>
        <span class="muted small">${M(t, "climate_rows.plan_sub")}</span>
        ${this.error?.id === e.id ? y`<div class="note bad">${M(t, "failed", { error: this.error.text })}</div>` : x}
        <div class="actions">
          <button @click=${() => this.close()}>${M(t, "climate_rows.close")}</button>
          <button class="main" ?disabled=${this.busy} @click=${() => void this.save(e)}>${M(t, "climate_rows.save")}</button>
        </div>
      </div>`;
	}
	render() {
		if (!this.climates.length) return x;
		let e = this.climates.find((e) => e.id === this.open);
		return y`<section class="card">
        <h2>${M(this.language, "climate.section")}</h2>
        ${this.climates.map((e) => this.row(e))}
      </section>
      ${e && this.draft ? this.dialog(e) : x}`;
	}
	static {
		this.styles = [P, o`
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
        color: var(--z-text);
        font-family: var(--z-font);
      }
      h2 {
        margin: 0 0 6px;
        font-size: 17px;
        font-weight: 600;
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 12px;
        padding: 12px 0;
        border-top: 1px solid var(--z-border);
      }
      .what {
        display: grid;
        gap: 2px;
        flex: 1 1 220px;
        min-width: 0;
      }
      .what b {
        font-weight: 600;
      }
      .temps {
        display: flex;
        align-items: baseline;
        gap: 8px;
        white-space: nowrap;
      }
      .big {
        font: 600 20px var(--z-font-head);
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
        font-size: 13px;
        white-space: nowrap;
        background: var(--z-track);
      }
      .chip.good {
        background: var(--z-good-bg);
        color: var(--z-good-text);
      }
      .chip.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .chip.info {
        background: var(--z-info-bg);
        color: var(--z-info-text);
      }
      button {
        min-height: 40px;
        padding: 0 16px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        cursor: pointer;
        white-space: nowrap;
      }
      button.main {
        border: 0;
        background: var(--z-accent);
        color: var(--z-on-accent);
        font-weight: 600;
      }
      button:disabled {
        opacity: 0.6;
        cursor: default;
      }
      .note {
        flex-basis: 100%;
        padding: 10px 12px;
        border-radius: 10px;
        font-size: 14px;
      }
      .note.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
      .scrim {
        position: fixed;
        inset: 0;
        z-index: 10;
        background: rgba(0, 0, 0, 0.5);
      }
      .box {
        position: fixed;
        z-index: 11;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: min(520px, calc(100vw - 32px));
        max-height: calc(100vh - 32px);
        overflow: auto;
        box-sizing: border-box;
        background: var(--z-card);
        color: var(--z-text);
        border: 1px solid var(--z-border);
        border-radius: 16px;
        padding: 20px 22px;
        display: grid;
        gap: 12px;
        font-family: var(--z-font);
      }
      .box h2 {
        font-size: 19px;
      }
      .season {
        margin-top: 4px;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--z-muted);
      }
      .rule {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-bg);
      }
      .rtext {
        display: grid;
        gap: 2px;
        flex: 1;
      }
      .rtitle {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 600;
      }
      .rtitle input {
        font: inherit;
        padding: 2px 6px;
        border-radius: 8px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
      }
      .toggle {
        flex: none;
        position: relative;
        width: 40px;
        min-height: 24px;
        height: 24px;
        padding: 0;
        border: 0;
        border-radius: 999px;
        background: var(--z-track);
      }
      .toggle span {
        position: absolute;
        top: 3px;
        left: 3px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #fff;
      }
      .toggle.on {
        background: var(--z-accent);
      }
      .toggle.on span {
        left: auto;
        right: 3px;
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
    `];
	}
};
I([C({ attribute: !1 })], q.prototype, "hass", void 0), I([C({ attribute: !1 })], q.prototype, "language", void 0), I([C({ attribute: !1 })], q.prototype, "climates", void 0), I([C({ attribute: !1 })], q.prototype, "now", void 0), I([C({ attribute: !1 })], q.prototype, "dear", void 0), I([C({
	type: Boolean,
	reflect: !0
})], q.prototype, "dark", void 0), I([w()], q.prototype, "open", void 0), I([w()], q.prototype, "draft", void 0), I([w()], q.prototype, "busy", void 0), I([w()], q.prototype, "error", void 0), q = I([k("zephyr-control-climate-list")], q);
// src/flow.ts
var Pr = "zephyr_control", Fr = "appliance", Ir = [
	"appliance",
	"charger",
	"climate",
	"car"
], Lr = /* @__PURE__ */ new Set([
	"running_w",
	"confirm_within",
	"start_grace",
	"power_entity"
]);
function Rr(e) {
	let t = e.selector ?? {};
	return "text" in t ? "text" : "time" in t ? "time" : "number" in t ? "number" : "select" in t ? t.select?.multiple ? "multi" : "choice" : "boolean" in t ? "boolean" : "device" in t ? "device" : "entity" in t ? "entity" : "unknown";
}
function zr(e) {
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
function Br(e) {
	let t = e.selector?.number?.unit_of_measurement;
	return typeof t == "string" ? t : null;
}
function Vr(e) {
	let t = e.selector?.number ?? {}, n = (e) => typeof e == "number" && Number.isFinite(e) ? String(e) : void 0;
	return {
		step: typeof t.step == "number" && t.step > 0 ? String(t.step) : "any",
		min: n(t.min),
		max: n(t.max)
	};
}
function Hr(e) {
	let t = e.description?.suggested_value ?? e.default;
	if (t != null) return t;
	let n = Rr(e);
	return n === "boolean" ? !1 : n === "multi" ? [] : "";
}
function Ur(e) {
	return Lr.has(e.name) ? !e.required || Hr(e) !== "" : !1;
}
function Wr(e) {
	return e === "entities" ? 3 : e === "user" ? 1 : 2;
}
function Gr(e, t) {
	let n = {};
	for (let r of e) {
		let e = t[r.name];
		if (e != null && e !== "") {
			if (Rr(r) === "boolean") n[r.name] = !!e;
			else if (Rr(r) === "multi") n[r.name] = Array.isArray(e) ? e : String(e).split(",").map((e) => e.trim()).filter(Boolean);
			else if (Rr(r) === "number") {
				let t = Number(e);
				Number.isNaN(t) || (n[r.name] = t);
			} else if (Rr(r) === "time") {
				let t = sr(String(e));
				n[r.name] = t ? `${t}:00` : e;
			} else n[r.name] = e;
		}
	}
	return n;
}
function Kr(e) {
	let t = /^(\d{1,2}):(\d{2})/.exec(String(e ?? ""));
	return t ? `${t[1].padStart(2, "0")}:${t[2]}` : "";
}
function qr(e, t, n) {
	return Object.values(e.devices ?? {}).filter((e) => !t || (e.config_entries ?? []).some((e) => n[e] === t)).map((e) => ({
		id: e.id,
		name: e.name_by_user || e.name || e.id
	})).sort((e, t) => e.name.localeCompare(t.name));
}
function Jr(e, t) {
	let n = t ?? {}, r = Array.isArray(n.include_entities) ? n.include_entities : null, i = [].concat(n.domain ?? []).map(String).filter(Boolean), a = [].concat(n.device_class ?? []).map(String).filter(Boolean);
	return (r ?? Object.keys(e.states)).filter((t) => {
		let n = e.states[t];
		return !(!r && !n || i.length && !i.includes(t.split(".")[0]) || a.length && !a.includes(String(n?.attributes.device_class ?? "")));
	}).map((t) => ({
		id: t,
		name: String(e.states[t]?.attributes.friendly_name ?? t)
	})).sort((e, t) => e.name.localeCompare(t.name));
}
var Yr = "config/config_entries/subentries/flow";
function Xr(e, t, n = Fr) {
	return e.callApi("POST", Yr, {
		handler: [t, n],
		show_advanced_options: !1
	});
}
function Zr(e, t, n, r = Fr) {
	return e.callApi("POST", Yr, {
		handler: [t, r],
		show_advanced_options: !1,
		source: "reconfigure",
		subentry_id: n
	});
}
function Qr(e, t, n) {
	return e.callApi("POST", `${Yr}/${t}`, n);
}
function $r(e, t) {
	return e.callApi("DELETE", `${Yr}/${t}`);
}
function ei(e, t, n) {
	return e.callWS({
		type: "config_entries/subentries/delete",
		entry_id: t,
		subentry_id: n
	});
}
async function ti(e) {
	let t = await e.callWS({ type: "config_entries/get" }), n = {};
	for (let e of t) n[e.entry_id] = e.domain;
	return {
		controlEntryId: t.find((e) => e.domain === "zephyr_control")?.entry_id ?? null,
		domains: n
	};
}
function ni(e, t) {
	return e.callWS({
		type: "config_entries/subentries/list",
		entry_id: t
	});
}
async function ri(e, t) {
	let n = {};
	for (let r of ["config_subentries", "selector"]) try {
		let i = await e.callWS({
			type: "frontend/get_translations",
			language: t,
			category: r,
			integration: [Pr]
		});
		Object.assign(n, i.resources ?? {});
	} catch {}
	return n;
}
function ii(e, t, n = null) {
	let r = e[`component.${Pr}.${t}`];
	return r ? r.replace(/\{(\w+)\}/g, (e, t) => n && t in n ? n[t] : e) : null;
}
// src/candidates.ts
async function ai(e) {
	if (!e.callWS) return null;
	try {
		let t = await e.callWS({ type: "zephyr_control/candidates" });
		return Array.isArray(t?.appliances) ? t.appliances : [];
	} catch (e) {
		if (Ge(e) === "unknown_command") return null;
		throw e;
	}
}
async function oi(e, t) {
	await e.callWS({
		type: "zephyr_control/take_over",
		appliance_id: t
	});
}
var si = /* @__PURE__ */ new Set([
	"washer",
	"dryer",
	"dishwasher",
	"washer_dryer",
	"dryer_heat_pump",
	"dryer_condenser"
]);
function ci(e) {
	return si.has(e.kind) || e.adapter !== null;
}
function li(e) {
	return e.adapter ? e.adapter === "plug" ? "found.plug" : "found.brand" : `found.reason.${e.reason ?? "no_brand_or_plug"}`;
}
// src/flow-dialog.ts
var ui = [
	"ready_by_mon",
	"ready_by_tue",
	"ready_by_wed",
	"ready_by_thu",
	"ready_by_fri",
	"ready_by_sat",
	"ready_by_sun"
], di = /* @__PURE__ */ new Set(["home_connect", "miele"]), J = class extends S {
	constructor(...e) {
		super(...e), this.language = "en", this.entryId = "", this.subentryType = "appliance", this.subentryId = "", this.applianceName = "", this.entryDomains = {}, this.dark = !1, this.step = null, this.values = {}, this.busy = !1, this.error = "", this.open = !1, this.stopped = "", this.texts = {}, this.count = 0, this.name = "", this.adapter = "", this.done = !1, this.onKey = (e) => {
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
				this.texts = await ri(this.hass, this.hass.language ?? this.language), this.show(this.subentryId ? await Zr(this.hass, this.entryId, this.subentryId, this.subentryType) : await Xr(this.hass, this.entryId, this.subentryType));
			} catch (e) {
				this.error = M(this.language, "failed", { error: T(e) });
			} finally {
				this.busy = !1;
			}
		}
	}
	show(e) {
		if (e.type === "abort" && e.reason !== "reconfigure_successful") {
			this.done = !0, this.step = null, this.stopped = this.haText(`abort.${e.reason}`, e.description_placeholders) ?? M(this.language, "flow.stopped", { reason: e.reason ?? "" });
			return;
		}
		if (e.type !== "form") {
			this.done = !0, this.close(e.type === "create_entry" || e.reason === "reconfigure_successful");
			return;
		}
		this.count += 1, this.step = e;
		let t = e.description_placeholders?.adapter;
		t && (this.adapter = t);
		let n = {};
		for (let t of e.data_schema ?? []) n[t.name] = Hr(t);
		this.values = n, this.open = Object.keys(e.errors ?? {}).some((t) => (e.data_schema ?? []).some((e) => e.name === t && Ur(e))), this.updateComplete.then(() => this.renderRoot.querySelector("input, select, button.chip")?.focus());
	}
	async next() {
		if (!this.hass || !this.step) return;
		let e = this.step.data_schema ?? [];
		this.step.step_id === "user" && (this.name = String(this.values.name ?? ""), this.adapter = String(this.values.adapter ?? "")), this.busy = !0, this.error = "";
		try {
			this.show(await Qr(this.hass, this.step.flow_id, Gr(e, this.values)));
		} catch (e) {
			this.error = M(this.language, "failed", { error: T(e) });
		} finally {
			this.busy = !1;
		}
	}
	async cancel() {
		if (this.step && !this.done && this.hass) try {
			await $r(this.hass, this.step.flow_id);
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
		return di.has(this.adapter) ? 3 : 2;
	}
	get appliance() {
		return this.subentryType === "appliance";
	}
	haText(e, t) {
		return ii(this.texts, `config_subentries.${this.subentryType}.${e}`, t ?? this.step?.description_placeholders);
	}
	label(e) {
		let t = `flow.field.${e}`, n = M(this.language, t, { adapter: M(this.language, `flow.option.adapter.${this.adapter}`) });
		return this.appliance && n !== t ? n : this.haText(`step.${this.step?.step_id}.data.${e}`) ?? (n === t ? e : n);
	}
	hint(e) {
		let t = `flow.hint.${e}`, n = M(this.language, t);
		return this.appliance && n !== t ? n : this.haText(`step.${this.step?.step_id}.data_description.${e}`) ?? (n === t ? null : n);
	}
	optionLabel(e, t) {
		let n = `flow.option.${e.name}.${t.value}`, r = M(this.language, n);
		if (this.appliance && r !== n) return r;
		let i = e.selector?.select?.translation_key;
		return (typeof i == "string" ? ii(this.texts, `selector.${i}.options.${t.value}`) : null) ?? t.label ?? (r === n ? t.value : r);
	}
	errorFor(e) {
		if (!e) return null;
		let t = `flow.error.${e}`, n = M(this.language, t);
		return n === t ? this.haText(`error.${e}`) ?? e : n;
	}
	render() {
		let e = this.language, t = this.step, n = t?.step_id, r = n === "reconfigure", i = this.appliance ? Wr(n) : this.count, a = this.appliance ? r || n === "entities" || n === "details" && !di.has(this.adapter) : r || n?.startsWith("reconfigure"), o = this.appliance ? M(e, `flow.title.${n ?? "user"}`, { name: this.name }) : this.haText(`step.${n}.title`) ?? (this.subentryId ? M(e, "flow.title.reconfigure", { name: this.name }) : M(e, `settings.kind.${this.subentryType}`)), s = this.appliance ? null : this.haText(`step.${n}.description`), c = t?.data_schema ?? [], l = c.filter((e) => !Ur(e)), u = c.filter((e) => Ur(e)), d = t?.errors ?? {};
		return y`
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
          ${t && !r ? y`<span class="muted small"
                >${this.appliance ? M(e, "flow.step", {
			n: i,
			total: this.total
		}) : M(e, "flow.step_n", { n: i })}</span
              >` : x}
          <h2 id="title">${this.stopped ? M(e, `settings.kind.${this.subentryType}`) : o}</h2>
        </div>
        ${s ? y`<p class="about muted small">${s}</p>` : x}
        ${this.stopped ? y`<div class="note">${this.stopped}</div>` : x}
        ${n === "entities" ? y`<div class="note">${M(e, "flow.entities_note")}</div>` : x}
        ${l.map((e) => ui.includes(e.name) ? e.name === ui[0] ? this.week(l, d) : x : this.field(e, d[e.name]))}
        ${u.length ? y`<details ?open=${this.open} @toggle=${(e) => this.open = e.target.open}>
              <summary>${M(e, "flow.advanced")}</summary>
              <div class="advanced">
                ${u.map((e) => this.field(e, d[e.name]))}
              </div>
            </details>` : x}
        ${d.base ? y`<div class="note bad">${this.errorFor(d.base)}</div>` : x}
        ${this.error ? y`<div class="note bad">${this.error}</div>` : x}
        <div class="actions">
          <button type="button" class="quiet" @click=${() => this.cancel()}>
            ${M(e, this.stopped ? "flow.close" : "flow.cancel")}
          </button>
          ${this.stopped ? x : y`<button type="submit" class="main" ?disabled=${this.busy || !t}>
                ${M(e, a && this.subentryId ? "flow.save" : a ? "flow.add" : "flow.next")}
              </button>`}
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
	week(e, t) {
		let n = e.filter((e) => ui.includes(e.name)), r = this.hint(ui[0]), i = n.map((e) => this.errorFor(t[e.name])).find(Boolean);
		return y`<div class="field" role="group" aria-label=${this.label(ui[0])}>
      <span>${M(this.language, "flow.week")}</span>
      <div class="week">
        ${n.map((e, t) => y`<label class="day"
            ><span class="muted small">${M(this.language, `flow.day.${t}`)}</span>
            ${lr(this.language, Kr(this.values[e.name]), (t) => this.set(e.name, t), { name: e.name })}</label
          >`)}
      </div>
      ${r ? y`<span class="hint">${r}</span>` : x}
      ${i ? y`<span class="field-error">${i}</span>` : x}
    </div>`;
	}
	field(e, t) {
		let n = this.values[e.name], r = this.hint(e.name), i = this.errorFor(t), a = this.label(e.name), o = y`${r ? y`<span class="hint">${r}</span>` : x}${i ? y`<span class="field-error">${i}</span>` : x}`, s = Rr(e);
		if (s === "choice") {
			let t = zr(e);
			return t.length <= 4 ? y`<div class="field" role="group" aria-label=${a}>
          <span>${a}</span>
          <div class="chips">
            ${t.map((t) => y`<button
                type="button"
                class="chip ${t.value === n ? "on" : ""}"
                aria-pressed=${t.value === n ? "true" : "false"}
                @click=${() => this.set(e.name, e.optional && t.value === n ? "" : t.value)}
              >
                ${this.optionLabel(e, t)}
              </button>`)}
          </div>
          ${o}
        </div>` : this.select(e, a, t.map((t) => ({
				id: t.value,
				name: this.optionLabel(e, t)
			})), o);
		}
		if (s === "boolean") return y`<label class="check">
        <input
          type="checkbox"
          .checked=${!!n}
          @change=${(t) => this.set(e.name, t.target.checked)}
        />
        <span>${a}</span>
        ${o}
      </label>`;
		if (s === "multi") {
			let t = new Set(Array.isArray(n) ? n.map(String) : []), r = (n, r) => {
				let i = new Set(t);
				r ? i.add(n) : i.delete(n), this.set(e.name, [...i]);
			}, i = zr(e);
			return i.every((t) => this.optionLabel(e, t).length <= 3) ? y`<div class="field" role="group" aria-label=${a}>
          <span>${a}</span>
          <div class="chips">
            ${i.map((n) => y`<button
                type="button"
                class="chip ${t.has(n.value) ? "on" : ""}"
                aria-pressed=${t.has(n.value) ? "true" : "false"}
                @click=${() => r(n.value, !t.has(n.value))}
              >
                ${this.optionLabel(e, n)}
              </button>`)}
          </div>
          ${o}
        </div>` : y`<div class="field" role="group" aria-label=${a}>
        <span>${a}</span>
        <div class="checks">
          ${i.map((n) => y`<label class="check"
              ><input
                type="checkbox"
                .checked=${t.has(n.value)}
                @change=${(e) => r(n.value, e.target.checked)}
              /><span>${this.optionLabel(e, n)}</span></label
            >`)}
        </div>
        ${o}
      </div>`;
		}
		if (s === "device") {
			let t = e.selector?.device?.integration;
			return this.select(e, a, qr(this.hass, typeof t == "string" ? t : void 0, this.entryDomains), o);
		}
		if (s === "entity") return this.select(e, a, Jr(this.hass, e.selector?.entity), o);
		if (s === "time") return y`<label class="field">
        <span>${a}</span>
        <span class="input-wrap">${lr(this.language, Kr(n), (t) => this.set(e.name, t), { name: e.name })}</span>
        ${o}
      </label>`;
		let c = s === "number" ? Br(e) : null, l = s === "number" ? Vr(e) : null;
		return y`<label class="field">
      <span>${a}</span>
      <span class="input-wrap">
        <input
          type=${s === "number" ? "number" : "text"}
          step=${l?.step ?? x}
          min=${l?.min ?? x}
          max=${l?.max ?? x}
          inputmode=${l ? l.step === "any" || l.step.includes(".") ? "decimal" : "numeric" : x}
          .value=${String(n ?? "")}
          ?required=${!!e.required}
          @input=${(t) => this.set(e.name, t.target.value)}
        />${c ? y`<span class="unit">${c}</span>` : x}
      </span>
      ${o}
    </label>`;
	}
	select(e, t, n, r) {
		let i = String(this.values[e.name] ?? "");
		return y`<label class="field">
      <span>${t}</span>
      <select
        @change=${(t) => this.set(e.name, t.target.value)}
      >
        <option value="" ?selected=${i === ""}>
          ${e.required ? M(this.language, "flow.choose") : M(this.language, "flow.none")}
        </option>
        ${n.map((e) => y`<option value=${e.id} ?selected=${e.id === i}>${e.name}</option>`)}
      </select>
      ${r}
    </label>`;
	}
	static {
		this.styles = [P, o`
      .check {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        font-size: 14px;
      }
      .check input {
        width: 20px;
        height: 20px;
        margin: 0;
        accent-color: var(--z-accent);
      }
      .check .hint,
      .check .field-error {
        flex-basis: 100%;
      }
      .checks {
        display: grid;
        gap: 6px;
      }
      .about {
        margin: 0;
      }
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
      .week {
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
        gap: 6px;
      }
      .week .day {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        min-width: 0;
      }
      .week .day input {
        width: 100% !important;
        min-width: 0;
        box-sizing: border-box;
        text-align: center;
        padding-left: 2px !important;
        padding-right: 2px !important;
        font-size: 14px;
        font-variant-numeric: tabular-nums;
      }
      @media (max-width: 480px) {
        .week {
          grid-template-columns: repeat(4, minmax(0, 1fr));
        }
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
I([C({ attribute: !1 })], J.prototype, "hass", void 0), I([C({ attribute: !1 })], J.prototype, "language", void 0), I([C({ attribute: !1 })], J.prototype, "entryId", void 0), I([C({ attribute: !1 })], J.prototype, "subentryType", void 0), I([C({ attribute: !1 })], J.prototype, "subentryId", void 0), I([C({ attribute: !1 })], J.prototype, "applianceName", void 0), I([C({ attribute: !1 })], J.prototype, "entryDomains", void 0), I([C({
	type: Boolean,
	reflect: !0
})], J.prototype, "dark", void 0), I([w()], J.prototype, "step", void 0), I([w()], J.prototype, "values", void 0), I([w()], J.prototype, "busy", void 0), I([w()], J.prototype, "error", void 0), I([w()], J.prototype, "open", void 0), I([w()], J.prototype, "stopped", void 0), I([w()], J.prototype, "texts", void 0), J = I([k("zephyr-control-flow-dialog")], J);
// src/settings.ts
var fi = y`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>`, pi = "control-changed", mi = {
	appliance: "washer",
	charger: "charger",
	climate: "airco",
	car: "car"
}, Y = class extends S {
	constructor(...e) {
		super(...e), this.language = "en", this.data = null, this.controlVersion = null, this.dark = !1, this.adding = !1, this.entryId = null, this.domains = {}, this.dialog = null, this.choosing = null, this.subentries = null, this.shadowBusy = !1, this.candidates = null, this.taking = null, this.asking = null, this.error = "", this.langPick = bt(), this.themePick = St(), this.diagBusy = !1, this.diagDone = "", this.diagError = "";
	}
	connectedCallback() {
		super.connectedCallback(), this.load();
	}
	updated(e) {
		e.has("adding") && this.adding && this.openAdd();
	}
	async load() {
		if (this.hass?.callWS && this.hass.user?.is_admin) try {
			let e = await ti(this.hass);
			this.entryId = e.controlEntryId, this.domains = e.domains, await this.loadList(), this.adding && this.openAdd();
		} catch (e) {
			this.error = M(this.language, "failed", { error: T(e) });
		}
	}
	async take(e) {
		if (this.hass && e.length) {
			this.error = "";
			try {
				for (let t of e) this.taking = t, await oi(this.hass, t);
				this.changed();
			} catch (e) {
				this.error = T(e);
			} finally {
				this.taking = null, await this.loadList();
			}
		}
	}
	found(e) {
		let t = this.candidates ?? [], n = t.filter(ci), r = t.filter((e) => !ci(e));
		if (!t.length) return x;
		let i = n.filter((e) => e.adapter), a = this.taking !== null, o = (t, n) => y`<div class="row">
      ${n ? N(t.kind.startsWith("dryer") ? "dryer" : t.kind, 32) : x}
      <div class="what">
        <span class="name">${t.name}</span>
        ${n ? y`<span class="muted small"
              >${M(e, li(t), { brand: M(e, `flow.option.adapter.${t.adapter ?? ""}`) })}</span
            >` : x}
      </div>
      ${t.adapter ? y`<button class="main" ?disabled=${a} @click=${() => this.take([t.appliance_id])}>
            ${this.taking === t.appliance_id ? M(e, "found.taking") : M(e, "found.take")}
          </button>` : y`<button ?disabled=${a} @click=${() => this.dialog = {
			type: "appliance",
			subentryId: "",
			name: ""
		}}>
            ${M(e, "found.add_self")}
          </button>`}
    </div>`;
		return y`<section class="card">
      <div class="found-head">
        <h2>${M(e, "found.title")}</h2>
        ${n.length ? y`<span class="muted small">${M(e, "found.count", { n: n.length })}</span>` : x}
      </div>
      ${n.length ? y`<span class="muted small">${M(e, "found.explain")}</span>` : x}
      ${n.map((e) => o(e, !0))}
      ${i.length > 1 ? y`<div class="actions">
            <button class="main" ?disabled=${a} @click=${() => this.take(i.map((e) => e.appliance_id))}>
              ${M(e, "found.take_all", { n: i.length })}
            </button>
          </div>` : x}
      ${r.length ? y`<details class="other">
            <summary>${M(e, "found.other", { n: r.length })}</summary>
            <span class="muted small">${M(e, "found.other_hint")}</span>
            ${r.map((e) => o(e, !1))}
          </details>` : x}
    </section>`;
	}
	async shadow(e) {
		if (this.hass) {
			this.shadowBusy = !0, this.error = "";
			try {
				await it(this.hass, e);
			} catch (e) {
				this.error = T(e);
			} finally {
				this.shadowBusy = !1;
			}
		}
	}
	async loadList() {
		if (this.hass && this.entryId) {
			try {
				this.subentries = await ni(this.hass, this.entryId);
			} catch {
				this.subentries = null;
			}
			try {
				this.candidates = this.hass.user?.is_admin ? await ai(this.hass) : null;
			} catch {
				this.candidates = null;
			}
		}
	}
	willUpdate(e) {
		e.has("data") && e.get("data") !== void 0 && this.loadList();
	}
	openAdd() {
		this.entryId && (this.choosing = "appliance");
	}
	changed() {
		this.dispatchEvent(new CustomEvent(pi, {
			bubbles: !0,
			composed: !0
		}));
	}
	async removeOne(e) {
		if (this.hass && this.entryId) {
			this.error = "";
			try {
				await ei(this.hass, this.entryId, e.id), await this.loadList(), this.changed();
			} catch (e) {
				this.error = M(this.language, "failed", { error: T(e) });
			} finally {
				this.asking = null;
			}
		}
	}
	display(e) {
		let t = (e, t, n, r, i) => y`<div class="seg" role="group" aria-label=${e}>
        ${t.map((e) => y`<button class="mode ${e === n ? "on" : ""}" aria-pressed=${e === n ? "true" : "false"} @click=${() => i(e)}>
              ${r(e)}
            </button>`)}
      </div>`;
		return y`<section class="card">
      <h2>${M(e, "display.title")}</h2>
      <div class="display">
        <b>${M(e, "display.language")}</b>
        ${t(M(e, "display.language"), [
			"auto",
			"nl",
			"en"
		], this.langPick, (t) => M(e, `display.lang_${t}`), (e) => {
			xt(e), this.langPick = e;
		})}
        <span></span><span class="muted small">${M(e, "display.language_help")}</span>
        <b>${M(e, "display.theme")}</b>
        ${t(M(e, "display.theme"), [
			"auto",
			"light",
			"dark"
		], this.themePick, (t) => M(e, `display.theme_${t}`), (e) => {
			Ct(e), this.themePick = e;
		})}
        <span></span><span class="muted small">${M(e, "display.theme_help")}</span>
      </div>
    </section>`;
	}
	render() {
		let e = this.language, t = !!this.hass?.user?.is_admin, n = this.data?.link, r = this.rows(e);
		return y`
      ${this.found(e)}
      <section class="card">
        <div class="head">
          <h2>${M(e, "settings.appliances")}</h2>
          ${t ? y`<button class="main" ?disabled=${!this.entryId} @click=${this.openAdd}>
                ${fi}${M(e, "settings.add")}
              </button>` : x}
        </div>
        ${t ? x : y`<div class="muted">${M(e, "settings.admin_only")}</div>`}
        ${Ir.map((n) => {
			let i = r.filter((e) => e.type === n);
			return i.length ? y`<div class="group">
                <h3>${M(e, `settings.group.${n}`)}</h3>
                ${i.map((n) => this.row(e, n, t))}
              </div>` : x;
		})}
        ${this.error ? y`<div class="note bad">${this.error}</div>` : x}
      </section>
      ${this.data && typeof this.data.shadow == "boolean" ? y`<section class="card">
            <h2>${M(e, "shadow_mode.title")}</h2>
            <label class="switch-row">
              <input
                type="checkbox"
                role="switch"
                .checked=${!!this.data.shadow}
                ?disabled=${this.shadowBusy}
                @change=${(e) => this.shadow(e.target.checked)}
              />
              <span class="switch-text">
                <b>${M(e, "shadow_mode.switch")}</b>
                <span class="muted small">${M(e, "shadow_mode.switch_hint")}</span>
              </span>
            </label>
          </section>` : x}
      ${this.display(e)}
      <section class="card">
        <h2>${M(e, "settings.link")}</h2>
        <div class="facts">
          <div class="fact">
            <span class="muted small">${M(e, "settings.link_state")}</span>
            <span
              >${n?.state === "ok" ? M(e, "settings.link_ok") : n ? M(e, `link.${n.state}`) : "—"}</span
            >
          </div>
          <div class="fact">
            <span class="muted small">${M(e, "settings.zephyr")}</span>
            <span>${n?.zephyr_version ?? "—"}</span>
          </div>
          <div class="fact">
            <span class="muted small">${M(e, "settings.control")}</span>
            <span>${this.controlVersion ?? "—"}</span>
          </div>
        </div>
      </section>
      ${t ? this.diagnostics(e) : x}
      ${this.choosing === null ? x : this.chooser(e)}
      ${this.dialog && this.entryId ? y`<zephyr-control-flow-dialog
            .hass=${this.hass}
            .language=${e}
            .entryId=${this.entryId}
            .subentryType=${this.dialog.type}
            .subentryId=${this.dialog.subentryId}
            .applianceName=${this.dialog.name}
            .entryDomains=${this.domains}
            ?dark=${this.dark}
            @closed=${(e) => {
			this.dialog = null, e.detail?.changed && (this.changed(), this.loadList()), this.dispatchEvent(new CustomEvent("dialog-closed", {
				bubbles: !0,
				composed: !0
			}));
		}}
          ></zephyr-control-flow-dialog>` : x}
    `;
	}
	rows(e) {
		let t = this.data, n = (n, r, i) => {
			let a = {
				type: n,
				id: r,
				name: i,
				about: "",
				kind: mi[n] ?? "washer",
				shadow: !1
			};
			if (n === "appliance") {
				let n = t?.appliances.find((e) => e.id === r);
				if (n) {
					a.kind = n.kind ?? "washer";
					let t = [M(e, `kind.${n.kind}`)];
					n.done_by && t.push(M(e, "settings.ready_by", { time: n.done_by })), a.about = t.join(" · "), a.shadow = n.mode === "shadow";
				}
			} else if (n === "charger") {
				let n = t?.chargers?.find((e) => e.id === r), i = t?.unusable?.find((e) => e.id === r);
				if (i ? (a.broken = !0, a.about = M(e, "unusable.settings", { why: ft(e, i.error) })) : t?.evcc?.some((e) => e.id === r) && (a.about = M(e, "settings.steered_by_evcc")), n) {
					let t = [];
					n.control === "evcc" && t.push(M(e, "settings.steered_by_control")), n.control === "external" ? t.push(M(e, "charger.app_steers", { car: M(e, "charger.the_car") })) : n.control === "switch" && t.push(M(e, "charger.by_switch")), n.phase_line && t.push(M(e, "charger.one_phase", { line: n.phase_line })), a.about = t.join(" · ");
				}
			} else if (n === "climate") {
				let n = t?.climates?.find((e) => e.id === r);
				n && (a.kind = n.kind, a.about = M(e, `climate.kind.${n.kind}`), a.shadow = n.mode === "shadow", a.mode = n.mode);
			} else if (n === "car") {
				let n = t?.cars?.find((e) => e.id === r);
				if (n) {
					let t = [];
					n.battery_kwh && t.push(`${n.battery_kwh} kWh`), n.charge_power_w && t.push(M(e, "settings.charges_with", { power: `${(n.charge_power_w / 1e3).toLocaleString(e, { maximumFractionDigits: 1 })} kW` })), a.about = t.join(" · ");
				}
			}
			return a;
		};
		return this.subentries ? this.subentries.filter((e) => Ir.includes(e.subentry_type)).map((e) => n(e.subentry_type, e.subentry_id, e.title)).sort((e, t) => e.name.localeCompare(t.name)) : [
			...(t?.appliances ?? []).map((e) => n("appliance", e.id, e.name)),
			...(t?.chargers ?? []).map((e) => n("charger", e.id, e.name)),
			...(t?.climates ?? []).map((e) => n("climate", e.id, e.name)),
			...(t?.cars ?? []).map((e) => n("car", e.id, e.name))
		];
	}
	chooser(e) {
		let t = () => {
			let e = this.choosing ?? "appliance";
			this.choosing = null, this.dialog = {
				type: e,
				subentryId: "",
				name: ""
			};
		};
		return y`<div class="overlay" @keydown=${(e) => e.key === "Escape" && (this.choosing = null)}>
      <div class="scrim" @click=${() => this.choosing = null}></div>
      <div class="box" role="dialog" aria-modal="true" aria-labelledby="choose-title">
        <div class="titles">
          <span class="muted small">${M(e, "settings.add")}</span>
          <h2 id="choose-title">${M(e, "settings.what")}</h2>
        </div>
        <div class="kinds" role="radiogroup" aria-labelledby="choose-title">
          ${Ir.map((n) => y`<button
              class="kind ${this.choosing === n ? "on" : ""}"
              role="radio"
              aria-checked=${this.choosing === n ? "true" : "false"}
              @click=${() => this.choosing = n}
              @dblclick=${t}
            >
              ${N(mi[n], 36)}
              <span class="kind-text">
                <b>${M(e, `settings.kind.${n}`)}</b>
                <span class="muted small">${M(e, `settings.kind_hint.${n}`)}</span>
              </span>
            </button>`)}
        </div>
        <div class="actions">
          <button class="quiet plain" @click=${() => this.choosing = null}>${M(e, "flow.cancel")}</button>
          <button class="main" @click=${t}>${M(e, "flow.next")}</button>
        </div>
      </div>
    </div>`;
	}
	diagnostics(e) {
		return y`<section class="card">
      <h2>${M(e, "diag.title")}</h2>
      <div class="diag">
        <span class="muted small">${M(e, "diag.text")}</span>
        <button ?disabled=${this.diagBusy} @click=${() => void this.download()}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>
          ${M(e, "diag.button")}
        </button>
      </div>
      ${this.diagDone ? y`<span class="muted small">✓ ${M(e, "diag.done", { file: this.diagDone })}</span>` : x}
      ${this.diagError ? y`<div class="note bad">${M(e, "failed", { error: this.diagError })}</div>` : x}
    </section>`;
	}
	async download() {
		if (this.hass?.callWS) {
			this.diagBusy = !0, this.diagError = "";
			try {
				let e = await this.hass.callWS({ type: "zephyr_control/diagnostics" }), t = null;
				if (e.download_url && this.hass.fetchWithAuth) try {
					let n = await this.hass.fetchWithAuth(e.download_url);
					n.ok && (t = await n.blob());
				} catch {
					t = null;
				}
				t ??= new Blob([JSON.stringify(e.data, null, 2)], { type: "application/json" });
				let n = URL.createObjectURL(t), r = document.createElement("a");
				r.href = n, r.download = e.filename, document.body.appendChild(r), r.click(), r.remove(), window.setTimeout(() => URL.revokeObjectURL(n), 1e4), this.diagDone = e.filename;
			} catch (e) {
				this.diagError = T(e);
			} finally {
				this.diagBusy = !1;
			}
		}
	}
	async setMode(e, t) {
		if (this.hass) try {
			await Tr(this.hass, e, t);
		} catch (e) {
			this.error = T(e);
		}
	}
	row(e, t, n) {
		let r = this.asking === t.id;
		return y`<div class="row">
      ${N(t.kind, 32)}
      <div class="what">
        <span class="name"
          >${t.name}
          ${t.shadow ? y`<span class="chip warn">${M(e, "settings.shadow")}</span>` : x}
          ${t.broken ? y`<span class="chip bad">${M(e, "unusable.chip")}</span>` : x}</span
        >
        ${t.about ? y`<span class="muted small">${t.about}</span>` : x}
      </div>
      ${t.mode === void 0 ? x : y`<label class="muted small planmode"
            >${M(e, "climate_rows.plan_label")}
            <select
              @change=${(e) => void this.setMode(t.id, e.target.value)}
            >
              ${[
			"off",
			"plan",
			"shadow",
			"solar"
		].map((n) => y`<option value=${n} ?selected=${n === t.mode}>
                  ${n === "off" ? M(e, "climate_rows.plan_none") : M(e, `climate.mode.${n}`)}
                </option>`)}
            </select></label
          >`}
      ${n && !r ? y`<button @click=${() => this.dialog = {
			type: t.type,
			subentryId: t.id,
			name: t.name
		}}>
              ${M(e, "settings.change")}
            </button>
            <button class="quiet" @click=${() => this.asking = t.id}>
              ${M(e, "settings.remove")}
            </button>` : x}
      ${r ? y`<div class="ask">
            <span>${M(e, "settings.remove_ask", { name: t.name })}</span>
            <button @click=${() => this.asking = null}>${M(e, "settings.remove_no")}</button>
            <button class="danger" @click=${() => this.removeOne(t)}>
              ${M(e, "settings.remove_yes")}
            </button>
          </div>` : x}
    </div>`;
	}
	static {
		this.styles = [P, o`
      .display {
        display: grid;
        grid-template-columns: minmax(90px, 140px) 1fr;
        gap: 6px 16px;
        align-items: center;
        margin-top: 8px;
      }
      .display .seg {
        justify-self: start;
      }
      .seg {
        display: inline-flex;
        flex-wrap: wrap;
        gap: 2px;
        padding: 3px;
        border-radius: 12px;
        border: 1px solid var(--z-border);
        background: var(--z-bg);
      }
      .seg .mode {
        min-height: 36px;
        padding: 0 12px;
        border: 0;
        border-radius: 9px;
        background: none;
        color: inherit;
        font: inherit;
        cursor: pointer;
      }
      .seg .mode.on {
        background: var(--z-accent);
        color: var(--z-on-accent);
        font-weight: 600;
      }
      @media (max-width: 560px) {
        .display {
          grid-template-columns: 1fr;
        }
        .display > span:empty {
          display: none;
        }
      }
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
      .switch-row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-bg);
        cursor: pointer;
      }
      .switch-row input {
        appearance: none;
        flex: none;
        width: 40px;
        height: 24px;
        margin: 0;
        border-radius: 999px;
        background: var(--z-track);
        position: relative;
        cursor: pointer;
      }
      .switch-row input::after {
        content: "";
        position: absolute;
        top: 3px;
        left: 3px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #fff;
        transition: left 0.15s;
      }
      .switch-row input:checked {
        background: var(--z-accent);
      }
      .switch-row input:checked::after {
        left: 19px;
      }
      .switch-row input:focus-visible {
        outline: 2px solid var(--z-accent);
        outline-offset: 2px;
      }
      .switch-text {
        display: grid;
        gap: 2px;
        font-size: 14px;
      }
      details.other summary {
        cursor: pointer;
        padding: 8px 0;
        color: var(--z-muted);
        font-size: 14px;
      }
      details.other .row {
        padding: 8px 0;
      }
      .found-head {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 4px 12px;
      }
      .found-head h2 {
        flex: 1;
      }
      .group h3 {
        margin: 12px 0 4px;
        font-size: 13px;
        font-weight: 600;
        color: var(--z-muted);
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }
      .overlay {
        position: fixed;
        inset: 0;
        z-index: 10;
        display: grid;
        place-items: center;
      }
      .scrim {
        position: absolute;
        inset: 0;
        background: rgba(0, 0, 0, 0.5);
      }
      .box {
        position: relative;
        width: min(560px, calc(100vw - 24px));
        max-height: calc(100vh - 24px);
        overflow: auto;
        box-sizing: border-box;
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 16px;
        padding: 22px 24px;
        display: grid;
        gap: 16px;
      }
      .titles {
        display: grid;
        gap: 4px;
      }
      .box h2 {
        font-size: 20px;
      }
      .kinds {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
        gap: 10px;
      }
      button.kind {
        min-height: 64px;
        padding: 12px 14px;
        justify-content: flex-start;
        text-align: left;
        gap: 12px;
        border-radius: 12px;
      }
      button.kind.on {
        border: 2px solid var(--z-accent);
        background: var(--z-info-bg);
      }
      .kind-text {
        display: grid;
        gap: 2px;
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      button.quiet.plain {
        color: var(--z-text);
      }
      .diag {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px 16px;
      }
      .diag .muted {
        flex: 1 1 280px;
      }
      .diag button {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .planmode {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .planmode select {
        min-height: 36px;
        border-radius: 8px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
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
      .chip.bad {
        background: var(--z-bad-bg, rgba(220, 80, 80, 0.18));
        color: var(--z-bad, #e57373);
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
I([C({ attribute: !1 })], Y.prototype, "hass", void 0), I([C({ attribute: !1 })], Y.prototype, "language", void 0), I([C({ attribute: !1 })], Y.prototype, "data", void 0), I([C({ attribute: !1 })], Y.prototype, "controlVersion", void 0), I([C({
	type: Boolean,
	reflect: !0
})], Y.prototype, "dark", void 0), I([C({ type: Boolean })], Y.prototype, "adding", void 0), I([w()], Y.prototype, "entryId", void 0), I([w()], Y.prototype, "domains", void 0), I([w()], Y.prototype, "dialog", void 0), I([w()], Y.prototype, "choosing", void 0), I([w()], Y.prototype, "subentries", void 0), I([w()], Y.prototype, "shadowBusy", void 0), I([w()], Y.prototype, "candidates", void 0), I([w()], Y.prototype, "taking", void 0), I([w()], Y.prototype, "asking", void 0), I([w()], Y.prototype, "error", void 0), I([w()], Y.prototype, "langPick", void 0), I([w()], Y.prototype, "themePick", void 0), I([w()], Y.prototype, "diagBusy", void 0), I([w()], Y.prototype, "diagDone", void 0), I([w()], Y.prototype, "diagError", void 0), Y = I([k("zephyr-control-settings")], Y);
// src/charger-control.ts
var hi = "zephyr_control";
function gi(e, t) {
	for (let n of Object.values(e.entities ?? {})) if (n.platform === hi && n.translation_key === t) return n.entity_id;
	return null;
}
async function _i(e, t, n) {
	try {
		await e.callWS(t);
	} catch (e) {
		if (Ge(e) !== "unknown_command") throw e;
		await n();
	}
}
function vi(e, t, n) {
	return _i(e, {
		type: `${hi}/charger_mode`,
		charger_id: t,
		mode: n
	}, async () => {
		let t = gi(e, "charge_mode");
		if (!t) throw Error("charge_mode");
		await e.callService("select", "select_option", {
			entity_id: t,
			option: n
		});
	});
}
function yi(e, t, n, r, i, a, o = {}) {
	let s = {
		type: `${hi}/charger_goal`,
		charger_id: t
	};
	return a !== void 0 && (s.not_before = a), o.fixedCurrent !== void 0 && (s.fixed_current = o.fixedCurrent), o.clearNext && (s.clear_next = !0), n && (s.ready_by = n), r !== null && (s.goal = r), _i(e, s, async () => {
		if (n) {
			let t = gi(e, "ready_by");
			if (!t) throw Error("ready_by");
			await e.callService("time", "set_value", {
				entity_id: t,
				time: `${n.slice(-5)}:00`
			});
		}
		if (r !== null) {
			let t = gi(e, i === "%" ? "goal_soc" : "goal_kwh");
			if (!t) throw Error("goal");
			await e.callService("number", "set_value", {
				entity_id: t,
				value: r
			});
		}
	});
}
async function bi(e, t, n) {
	await e.callWS({
		type: `${hi}/charger_car`,
		charger_id: t,
		car_id: n
	});
}
async function xi(e, t) {
	await e.callWS({
		type: `${hi}/charger_accept_power`,
		charger_id: t
	});
}
// src/ready-by.ts
function Si(e) {
	return `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, "0")}-${String(e.getDate()).padStart(2, "0")}`;
}
function Ci(e) {
	if (!e) return null;
	let t = new Date(e);
	return Number.isNaN(t.getTime()) ? null : Si(t);
}
function wi(e, t = Date.now()) {
	let [n, r] = e.split(":").map(Number), i = new Date(t);
	return i.setHours(n, r, 0, 0), i.getTime() <= t && i.setDate(i.getDate() + 1), Si(i);
}
function Ti(e, t, n = Date.now()) {
	let r = O(e.ready_by) ?? e.default_ready_by ?? null;
	if (!r) return null;
	let i = e.ready_by ? Date.parse(e.ready_by) : NaN;
	return !Number.isNaN(i) && i - n > 864e5 ? {
		key: "charger.ready_on",
		params: {
			date: new Intl.DateTimeFormat(t, {
				weekday: "short",
				day: "numeric",
				month: "short"
			}).format(i),
			time: r
		}
	} : {
		key: "charger.ready_by",
		params: { time: r }
	};
}
function Ei(e, t, n = Date.now()) {
	let r = new Date(n);
	return t === "tomorrow" && r.setDate(r.getDate() + 1), `${Si(r)}T${e}`;
}
function Di(e, t = Date.now()) {
	let n = Ci(e ?? null);
	return n !== null && n > Si(new Date(t)) ? "tomorrow" : "today";
}
function Oi(e, t, n = Date.now()) {
	let r = new Date(n);
	return e === "tomorrow" && r.setDate(r.getDate() + 1), new Intl.DateTimeFormat(t, {
		weekday: "short",
		day: "numeric",
		month: "short"
	}).format(r);
}
// src/charger-dialog.ts
var X = class extends S {
	constructor(...e) {
		super(...e), this.language = "en", this.charger = null, this.dark = !1, this.readyBy = "", this.readyDate = "", this.dateChosen = !1, this.goal = "", this.notBefore = "", this.notBeforeDay = "today", this.fixed = "", this.busy = !1, this.error = "", this.onKey = (e) => {
			e.key === "Escape" && this.close();
		};
	}
	get upcoming() {
		return this.charger?.state === "idle";
	}
	get source() {
		let e = this.charger;
		return e ? this.upcoming ? e.next ?? {
			ready_by: null,
			goal: null,
			not_before: null,
			fixed_current: null
		} : {
			ready_by: e.ready_by,
			goal: e.goal,
			not_before: e.not_before ?? null,
			fixed_current: e.fixed_current ?? null
		} : {
			ready_by: null,
			goal: null,
			not_before: null,
			fixed_current: null
		};
	}
	connectedCallback() {
		super.connectedCallback();
		let e = this.source;
		this.readyBy = O(e.ready_by) ?? this.charger?.default_ready_by ?? "";
		let t = this.readyBy ? wi(this.readyBy) : "";
		this.readyDate = Ci(e.ready_by) ?? t, this.dateChosen = this.readyDate !== t, this.goal = e.goal == null ? "" : String(e.goal), this.notBefore = O(e.not_before) ?? "", this.notBeforeDay = Di(e.not_before), this.fixed = e.fixed_current == null ? "" : String(e.fixed_current), this.addEventListener("keydown", this.onKey);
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
		let t = this.source, n = O(t.ready_by), r = Ci(t.ready_by), i = null;
		this.dateChosen && this.readyDate && this.readyBy ? (this.readyDate !== r || this.readyBy !== n) && (i = `${this.readyDate}T${this.readyBy}`) : this.readyBy && this.readyBy !== n && (i = this.readyBy);
		let a = this.goal === "" ? null : Number(this.goal), o = this.notBefore ? Ei(this.notBefore, this.notBeforeDay) : null, s = t.not_before ? `${Ci(t.not_before)}T${O(t.not_before)}` : null, c = this.fixed === "" ? null : Number(this.fixed);
		this.busy = !0, this.error = "";
		try {
			await yi(this.hass, e.id, i, a !== null && !Number.isNaN(a) && a !== t.goal ? a : null, e.goal_unit, o === s ? void 0 : o, { fixedCurrent: c !== t.fixed_current && !Number.isNaN(c) ? c : void 0 }), this.close();
		} catch (e) {
			this.error = M(this.language, "failed", { error: T(e) });
		} finally {
			this.busy = !1;
		}
	}
	async clearNext() {
		let e = this.charger;
		if (this.hass && e) {
			this.busy = !0;
			try {
				await yi(this.hass, e.id, null, null, e.goal_unit, void 0, { clearNext: !0 }), this.close();
			} catch (e) {
				this.error = M(this.language, "failed", { error: T(e) });
			} finally {
				this.busy = !1;
			}
		}
	}
	current(e, t) {
		let n = this.charger?.current_range;
		if (!n) return x;
		let [r, i] = n, a = Number(this.fixed), o = this.charger?.phases ?? 1;
		return y`<div class="two">
        <label
          >${M(e, "charger.dialog.current")}
          <span class="quick current">
            <button type="button" class="chip ${this.fixed === "" ? "on" : ""}" @click=${() => this.fixed = ""}>
              ${M(e, "charger.dialog.current_auto", {
			min: r,
			max: i
		})}
            </button>
            <button
              type="button"
              class="chip ${this.fixed === "" ? "" : "on"}"
              @click=${() => this.fixed = this.fixed || String(i)}
            >
              ${M(e, "charger.dialog.current_fixed")}
            </button>
            ${this.fixed === "" ? x : y`<span class="with-unit amps"
                  ><input
                    type="number"
                    min=${r}
                    max=${i}
                    step="1"
                    aria-label=${M(e, "charger.dialog.current")}
                    .value=${this.fixed}
                    @input=${(e) => this.fixed = e.target.value || String(r)}
                  /><span class="unit">A</span></span
                >`}
          </span>
        </label>
      </div>
      ${this.fixed !== "" && a > 0 ? y`<div class="info">
            ${M(e, "charger.dialog.current_info", {
			a: Math.min(i, Math.max(r, a)),
			phases: o,
			kw: E(Math.min(i, Math.max(r, a)) * 230 * o, t) ?? "",
			when: M(e, this.upcoming ? "charger.dialog.when_next" : "charger.dialog.when_session")
		})}
          </div>` : x}`;
	}
	readyMs() {
		return this.readyBy ? (/* @__PURE__ */ new Date(`${this.readyDate || wi(this.readyBy)}T${this.readyBy}`)).getTime() : NaN;
	}
	window(e) {
		if (!this.notBefore) return {
			text: M(e, "charger.dialog.not_before_empty"),
			bad: !1
		};
		let t = Ei(this.notBefore, this.notBeforeDay), n = this.readyMs();
		if (Number.isNaN(n) || new Date(t).getTime() >= n) return {
			text: M(e, "charger.dialog.not_before_late"),
			bad: !0
		};
		let r = F(this.hass, e), i = (e) => A(new Date(e).toISOString(), r, NaN) ?? "";
		return {
			text: M(e, "charger.dialog.not_before_window", {
				from: i(new Date(t).getTime()),
				until: i(n)
			}),
			bad: !1
		};
	}
	render() {
		let e = this.language, t = F(this.hass, e), n = this.window(e), r = this.charger?.goal_unit === "%", i = /* @__PURE__ */ new Date(), a = Ci(this.charger?.latest_ready_by ?? null) ?? Si(new Date(i.getTime() + 864e5)), o = !!this.readyBy && !!this.readyDate && this.readyDate !== wi(this.readyBy);
		return y`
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
        <h2 id="title">${M(e, this.upcoming ? "charger.dialog.title_next" : "charger.dialog.title")}</h2>
        ${this.upcoming ? y`<div class="info">${M(e, "charger.dialog.next_info")}</div>` : x}
        <div class="two">
          <label
            >${M(e, "charger.dialog.ready_date")}
            <input
              type="date"
              min=${Si(i)}
              max=${a}
              .value=${this.readyDate}
              @input=${(e) => {
			this.readyDate = e.target.value, this.dateChosen = !0;
		}}
          /></label>
          <label
            >${M(e, "charger.dialog.ready_by")}
            ${lr(e, this.readyBy, (e) => {
			this.readyBy = e, !this.dateChosen && this.readyBy && (this.readyDate = wi(this.readyBy));
		})}</label
          >
        </div>
        <div class="two">
          <label
            >${M(e, "charger.dialog.not_before")}
            ${lr(e, this.notBefore, (e) => this.notBefore = e)}</label
          >
          <label
            >${M(e, "charger.dialog.not_before_day")}
            <select
              .value=${this.notBeforeDay}
              ?disabled=${!this.notBefore}
              @change=${(e) => this.notBeforeDay = e.target.value}
            >
              ${["today", "tomorrow"].map((n) => y`<option value=${n} ?selected=${n === this.notBeforeDay}>
                    ${M(e, `charger.dialog.${n}`, { date: Oi(n, t) })}
                  </option>`)}
            </select></label
          >
        </div>
        <div class="info ${n.bad ? "bad" : ""}">${n.text}</div>
        <div class="two">
          <label
            >${M(e, r ? "charger.dialog.goal_soc" : "charger.dialog.goal_kwh")}
            <span class="with-unit"
              ><input
                type="number"
                min=${r ? 10 : 1}
                max=${r ? 100 : 150}
                step=${r ? 5 : 1}
                .value=${this.goal}
                @input=${(e) => this.goal = e.target.value}
              /><span class="unit">${r ? "%" : "kWh"}</span></span
            >
          </label>
        </div>
        ${r ? x : y`<div class="quick">
              ${[
			10,
			20,
			40
		].map((e) => y`<button
                  type="button"
                  class="chip ${String(e) === this.goal ? "on" : ""}"
                  @click=${() => this.goal = String(e)}
                >
                  +${e} kWh
                </button>`)}
            </div>`}
        ${this.current(e, t)}
        ${o ? y`<div class="info">${M(e, "charger.dialog.date_once")}</div>` : x}
        <div class="info">${M(e, "charger.dialog.replan")}</div>
        ${this.error ? y`<div class="note bad">${this.error}</div>` : x}
        <div class="actions">
          ${this.upcoming && this.charger?.next ? y`<button type="button" class="quiet forget" ?disabled=${this.busy} @click=${this.clearNext}>
                ${M(e, "charger.dialog.clear_next")}
              </button>` : x}
          <button type="button" class="quiet" @click=${this.close}>
            ${M(e, "charger.dialog.cancel")}
          </button>
          <button type="submit" class="main" ?disabled=${this.busy || n.bad}>
            ${M(e, "charger.dialog.save")}
          </button>
        </div>
      </form>
    `;
	}
	static {
		this.styles = [P, o`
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
      .quick.current {
        margin: 0;
        align-items: center;
      }
      .amps {
        max-width: 110px;
      }
      .forget {
        margin-right: auto;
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
      .info.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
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
I([C({ attribute: !1 })], X.prototype, "hass", void 0), I([C({ attribute: !1 })], X.prototype, "language", void 0), I([C({ attribute: !1 })], X.prototype, "charger", void 0), I([C({
	type: Boolean,
	reflect: !0
})], X.prototype, "dark", void 0), I([w()], X.prototype, "readyBy", void 0), I([w()], X.prototype, "readyDate", void 0), I([w()], X.prototype, "goal", void 0), I([w()], X.prototype, "notBefore", void 0), I([w()], X.prototype, "notBeforeDay", void 0), I([w()], X.prototype, "fixed", void 0), I([w()], X.prototype, "busy", void 0), I([w()], X.prototype, "error", void 0), X = I([k("zephyr-control-charger-dialog")], X);
// src/charger.ts
var ki = y`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.1 9.1 4.5 4.5 0 0 0 7 18z" /></svg>`, Ai = y`<svg class="icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4" y="3" width="11" height="18" rx="2" /><path d="M7 7h5" /><path d="M10.5 10 8 14h3l-2 4" /><path d="M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-2-2" /></svg>`, Z = class extends S {
	constructor(...e) {
		super(...e), this.language = "en", this.data = null, this.charger = null, this.dark = !1, this.compact = !1, this.busy = !1, this.open = !1, this.error = "", this.adjusting = !1, this.chosen = null;
	}
	get locale() {
		return F(this.hass, this.language);
	}
	willUpdate(e) {
		e.has("charger") && this.chosen && this.charger?.mode === this.chosen && (this.chosen = null);
	}
	async act(e) {
		this.busy = !0, this.error = "";
		try {
			await e();
		} catch (e) {
			this.error = M(this.language, "failed", { error: T(e) });
		} finally {
			this.busy = !1;
		}
	}
	async mode(e) {
		if (this.hass && this.charger) {
			this.busy = !0, this.error = "", this.chosen = e;
			try {
				await vi(this.hass, this.charger.id, e);
			} catch (e) {
				this.chosen = null, this.error = M(this.language, "failed", { error: T(e) });
			} finally {
				this.busy = !1;
			}
		}
	}
	render() {
		let e = this.charger, t = this.data;
		if (!e || !t) return y``;
		if (this.compact) return this.row(e, t);
		let n = this.language, r = this.locale, i = e.state !== "idle", a = i ? e.connected_at ? M(n, "charger.connected_at", { time: A(e.connected_at, r) ?? "" }) : null : e.last_session?.energy_kwh == null ? null : M(n, "charger.last_session", {
			energy: D(e.last_session.energy_kwh, r) ?? "",
			time: A(e.last_session.finished_at ?? null, r) ?? ""
		}), o = e.state === "blocked" ? this.chosen : this.chosen ?? e.mode, s = e.state === "done" || e.reason === "full_or_absent" ? null : E(e.power_w, r), c = Ze(e), l = Qe(t.now, t.horizon_end, e.blocks), u = (e) => e ? Qe(t.now, t.horizon_end, [{
			start: e.start,
			end: e.end,
			power_w: 0
		}]) : [], d = e.control === "external" ? u(e.external_window) : [], f = e.control === "external" && e.advice && (e.advice.saving_eur ?? 0) > 0 ? u(e.advice) : [], p = $e(t.now, t.horizon_end, e.ready_by), m = Ti(e, r), h = m ? M(n, m.key, m.params) : null, g = e.control === "external", _ = [e.car ? e.name : null];
		e.control === "switch" && _.push(M(n, "charger.by_switch")), e.control === "automation" && _.push(M(n, "charger.by_automation")), e.control === "evcc" && _.push(M(n, "charger.via_evcc")), e.phase_line && _.push(M(n, "charger.one_phase", { line: e.phase_line })), g && _.push(M(n, "charger.app_steers", { car: e.car?.name ?? M(n, "charger.the_car") }));
		let ee = _.filter(Boolean).join(" · "), te = tt(g ? [] : et(e.blocks), M(n, "charger.and")), ne = t.chargers ?? [];
		return y`
      <section class="card">
        <div class="head">
          ${Ai}
          <div class="title">
            <h2>${nt(e)}</h2>
            ${ee ? y`<span class="muted small">${ee}</span>` : x}
            ${a ? y`<span class="muted small">${a}</span>` : x}
          </div>
          <span class="chip ${qe(e)}">${M(n, Je(e))}</span>
        </div>
        ${this.cars(e)}
        ${this.request(e)}
        ${e.shadow && !g && e.target_w && e.state !== "done" && e.state !== "idle" ? at(M(n, "shadow_mode.would"), M(n, "shadow_mode.would_charge", { power: E(e.target_w, r) ?? "" })) : x}
        ${g ? this.external(e) : x}
        ${!g && te && i && e.state !== "done" ? y`<div class="window">
              <span class="muted small">${M(n, e.shadow ? "shadow_mode.would_charge_window" : "charger.charges")}</span>
              <span class="big">${te}${e.planned_kwh == null ? "" : ` · ${D(e.planned_kwh, r)}`}</span>
            </div>` : x}
        ${Xe(e, ne).filter((e) => e.key === "charger.reason.other_captain").map((t) => this.note(t.key, t.tone, e, h))}
        ${i && s && !g && e.mode === "solar" ? y`<div class="power">
              <div class="pv"><span class="muted small">${M(n, "charger.charging")}</span><span class="big">${s}</span></div>
              ${e.follows_solar ? y`<div class="pv"><span class="muted small">${M(n, "charger.sun")}</span><span class="own-sun good">${M(n, "charger.follows_solar")}</span></div>` : e.solar_surplus_w == null ? x : y`<div class="pv"><span class="muted small">${M(n, "charger.solar_over")}</span><span class="big good">${E(e.solar_surplus_w, r)}</span></div>`}
            </div>` : i && s && !g ? y`<div class="power">
                <span class="big">${s}</span>
                <span class="muted"
                  >${e.target_w && e.state !== "blocked" ? M(n, "charger.of_planned", { power: E(e.target_w, r) ?? "" }) : M(n, "charger.now")}</span
                >
              </div>` : x}
        ${i || g ? x : y`<span class="muted small">${M(n, "charger.on_connect")}</span>`}
        <div class="modes" ?hidden=${g} role="group" aria-label=${M(n, "charger.modes")}>
          ${Ke.map((e) => y`<button
              class="mode ${e === o ? "on" : ""}"
              aria-pressed=${e === o ? "true" : "false"}
              ?disabled=${this.busy}
              @click=${() => this.mode(e)}
            >
              ${M(n, `charger.mode.${e}`)}
            </button>`)}
        </div>
        ${!i && e.control !== "external" && (e.mode === "plan" || e.mode === "solar") ? y`<div class="session">
              <span>${e.next ? ji(e, n, r) : M(n, "charger.dialog.title_next")}</span>
              <button class="small-btn" @click=${() => this.adjusting = !0}>${M(n, "charger.adjust")}</button>
            </div>` : x}
        ${i && (e.mode === "plan" || e.mode === "solar") ? y`<div class="session">
              <span
                >${h ? y`<b>${h}</b>` : x}${h && e.goal !== null ? " · " : ""}${e.goal === null ? x : y`<b>${e.goal_unit === "%" ? M(n, "charger.goal_soc", { n: e.goal }) : M(n, "charger.goal_kwh", { n: e.goal })}</b>`}</span
              >
              <button class="small-btn" @click=${() => this.adjusting = !0}>
                ${M(n, "charger.adjust")}
              </button>
            </div>` : x}
        ${!i && !g ? y`<span class="muted small"
              >${e.assumed_connected ? M(n, "charger.assumed_hint", { time: h ?? "" }) : h ? M(n, "charger.connect_hint", { time: h }) : M(n, "charger.connect_hint_plain")}</span
            >` : x}
        ${Xe(e, ne).filter((e) => e.key !== "charger.reason.other_captain").map((t) => this.note(t.key, t.tone, e, h))}
        ${i && c !== null ? y`<div class="progress">
              <div class="progress-text">
                <span
                  >${M(n, "charger.charged_of", {
			charged: D(e.charged_kwh, r) ?? "",
			total: D((e.charged_kwh ?? 0) + (e.remaining_kwh ?? 0), r) ?? ""
		})}</span
                ><span class="muted">${c}%</span>
              </div>
              <div class="track"><div class="fill" style="width:${c}%"></div></div>
            </div>` : x}
        ${i ? this.stats(e) : x}
        ${l.length || d.length || i && p !== null ? y`<div class="bar-wrap" aria-hidden="true">
              <div class="bar">
                ${l.map((t) => y`<div
                      class="span ${e.mode === "solar" ? "solar" : ""}"
                      style="left:${t.from * 100}%;width:${Math.max(.8, (t.to - t.from) * 100)}%"
                    ></div>`)}
                ${d.map((e) => y`<div class="span app" style="left:${e.from * 100}%;width:${Math.max(.8, (e.to - e.from) * 100)}%"></div>`)}
                ${f.map((e) => y`<div class="span advice-span" style="left:${e.from * 100}%;width:${Math.max(.8, (e.to - e.from) * 100)}%"></div>`)}
                <div class="mark now"></div>
                ${p === null ? x : y`<div class="mark goal" style="left:${p * 100}%"></div>`}
              </div>
              <div class="ticks">${this.ticks(t)}</div>
              <div class="legend muted">
                ${d.length ? y`<span><i class="swatch app"></i>${M(n, "charger.legend_app")}</span>
                      ${f.length ? y`<span><i class="swatch advice-span"></i>${M(n, "charger.legend_advice")}</span>` : x}` : y`<span><i class="swatch ${e.mode === "solar" ? "solar" : ""}"></i>${M(n, e.mode === "solar" ? "charger.legend_solar" : "charger.legend_plan")}</span>`}
                ${p === null ? x : y`<span><i class="goal-line"></i>${M(n, "charger.legend_ready")}</span>`}
              </div>
            </div>` : x}
        ${e.cloud ? y`<div class="cloud muted small">${ki}${M(n, "charger.cloud")}</div>` : x}
        ${this.error ? y`<div class="note bad">${this.error}</div>` : x}
      </section>
      ${this.adjusting ? y`<zephyr-control-charger-dialog
            .hass=${this.hass}
            .language=${n}
            .charger=${e}
            ?dark=${this.dark}
            @closed=${() => this.adjusting = !1}
          ></zephyr-control-charger-dialog>` : x}
    `;
	}
	row(e, t) {
		let n = this.language, r = this.locale, i = e.state !== "idle", a = e.control === "external", o = e.state === "blocked" ? this.chosen : this.chosen ?? e.mode, s = Ti(e, r), c = s ? M(n, s.key, s.params) : null, l = e.state === "done" || e.reason === "full_or_absent" ? null : E(e.power_w, r), u = Ze(e), d = a ? null : tt(et(e.blocks), M(n, "charger.and")), f = [];
		if (e.control === "evcc" && f.push(M(n, "charger.via_evcc")), e.car && f.push(e.car.name), i) {
			c && f.push(c), e.wanted_by && f.push(M(n, "charger.row.week_later", { time: A(e.wanted_by, r) ?? "" })), e.state === "done" && e.keep_on_full && f.push(M(n, "charger.row.kept_on"));
			let t = e.not_before && Date.parse(e.not_before) > Date.now() ? A(e.not_before, r) : null;
			t && e.state !== "done" && f.push(M(n, "charger.row.from", { time: t })), e.goal !== null && (e.mode === "plan" || e.mode === "solar") && f.push(e.goal_unit === "%" ? M(n, "charger.goal_soc", { n: e.goal }) : M(n, "charger.goal_kwh", { n: e.goal })), e.state === "charging" && l ? f.push(M(n, "charger.row.charging_now", { power: l })) : d && e.state !== "done" && f.push(M(n, "charger.row.charges", { time: d })), e.mode === "plan" && e.cost_eur !== null && f.push(j(e.cost_eur, r)), e.fixed_current != null && f.push(M(n, "charger.row.amps", { a: e.fixed_current }));
		} else e.next ? f.push(ji(e, n, r)) : e.last_session?.energy_kwh != null && f.push(M(n, "charger.last_session", {
			energy: D(e.last_session.energy_kwh, r) ?? "",
			time: A(e.last_session.finished_at ?? null, r) ?? ""
		}));
		a && e.external_window && f.push(M(n, "charger.row.app_charges", { time: `${O(e.external_window.start)} – ${O(e.external_window.end)}` }));
		let p = Xe(e, t.chargers ?? []), m = this.open ? p : p.filter((e) => e.tone === "bad");
		return y`
      <div class="row">
        <button
          type="button"
          class="what"
          aria-expanded=${this.open ? "true" : "false"}
          @click=${() => this.open = !this.open}
        >
          ${N("charger", 32)}
          <span class="lines">
            <span class="name"><b>${nt(e)}</b><span class="chip ${qe(e)}">${M(n, Je(e))}</span></span>
            ${f.length ? y`<span class="muted small">${f.join(" · ")}</span>` : x}
            ${i && u !== null ? y`<span class="track thin" aria-hidden="true"><span class="fill" style="width:${u}%"></span></span>` : x}
          </span>
        </button>
        <span class="acts">
          ${a ? x : y`<span class="seg" role="group" aria-label=${M(n, "charger.modes")}>
                ${Ke.map((e) => y`<button
                    class="mode ${e === o ? "on" : ""}"
                    aria-pressed=${e === o ? "true" : "false"}
                    title=${M(n, `charger.mode.${e}`)}
                    ?disabled=${this.busy}
                    @click=${() => this.mode(e)}
                  >
                    ${M(n, `charger.row.mode.${e}`)}
                  </button>`)}
              </span>`}
          ${!a && (e.mode === "plan" || e.mode === "solar") ? y`<button class="small-btn" @click=${() => this.adjusting = !0}>${M(n, "charger.adjust")}…</button>` : x}
        </span>
      </div>
      ${m.map((t) => this.note(t.key, t.tone, e, c))}
      ${this.open ? y`<div class="details">
            ${this.cars(e)}
            ${this.request(e)}
            ${e.shadow && !a && e.target_w && e.state !== "done" && i ? at(M(n, "shadow_mode.would"), M(n, "shadow_mode.would_charge", { power: E(e.target_w, r) ?? "" })) : x}
            ${a ? this.external(e) : x}
            ${i && u !== null ? y`<span class="small">${M(n, "charger.charged_of", {
			charged: D(e.charged_kwh, r) ?? "",
			total: D((e.charged_kwh ?? 0) + (e.remaining_kwh ?? 0), r) ?? ""
		})}</span>` : x}
            ${i ? this.stats(e) : x}
            ${!i && !a ? y`<span class="muted small"
                  >${e.assumed_connected ? M(n, "charger.assumed_hint", { time: c ?? "" }) : c ? M(n, "charger.connect_hint", { time: c }) : M(n, "charger.connect_hint_plain")}</span
                >` : x}
            ${e.cloud ? y`<div class="cloud muted small">${ki}${M(n, "charger.cloud")}</div>` : x}
          </div>` : x}
      ${this.error ? y`<div class="note bad">${this.error}</div>` : x}
      ${this.adjusting ? y`<zephyr-control-charger-dialog
            .hass=${this.hass}
            .language=${n}
            .charger=${e}
            ?dark=${this.dark}
            @closed=${() => this.adjusting = !1}
          ></zephyr-control-charger-dialog>` : x}
    `;
	}
	request(e) {
		let t = rt(e);
		if (!t) return x;
		let n = this.language, r = [M(n, t.key)];
		return t.current != null && r.push(`${t.current} A`), t.phases != null && r.push(M(n, t.phases === 1 ? "charger.request.one_phase" : "charger.request.phases", { n: t.phases })), y`<div class="window">
        <span class="muted small">${M(n, "charger.request.label")}</span>
        <span class="big">${r.join(" · ")}</span>
      </div>
      <span class="muted small">${M(n, "charger.request.note")}</span>`;
	}
	cars(e) {
		let t = this.data?.cars ?? [];
		if (!t.length || e.state === "idle" && !e.assumed_connected) return x;
		let n = this.language, r = e.car?.id ?? null;
		return y`<div class="cars" role="group" aria-label=${M(n, "charger.car")}>
      <span class="muted small">${M(n, "charger.car")}</span>
      ${t.map((t) => y`<button
          class="pill ${t.id === r ? "on" : ""}"
          aria-pressed=${t.id === r ? "true" : "false"}
          ?disabled=${this.busy}
          @click=${() => t.id !== r && this.act(() => bi(this.hass, e.id, t.id))}
        >
          ${t.name}
        </button>`)}
      <button
        class="pill ${r === null ? "on" : ""}"
        aria-pressed=${r === null ? "true" : "false"}
        ?disabled=${this.busy}
        @click=${() => r !== null && this.act(() => bi(this.hass, e.id, null))}
      >
        ${M(n, "charger.other_car")}
      </button>
    </div>`;
	}
	external(e) {
		let t = this.language, n = this.locale, r = e.external_window, i = e.advice, a = e.car?.name ?? M(t, "charger.the_car"), o = i && (i.saving_eur === null || i.saving_eur <= 0), s = E(e.target_w || null, n);
		return y`
      ${r ? y`<div class="window">
            <span class="muted small">${M(t, "charger.app_charges")}</span>
            <span class="big">${O(r.start)} – ${O(r.end)}</span>
          </div>` : y`<span class="muted small">${M(t, "charger.no_app_window")}</span>`}
      ${i ? y`<div class="advice ${o ? "good" : ""}">
            <span class="advice-label">${M(t, "charger.advice")}</span>
            <span class="advice-main"
              >${o ? M(t, "charger.advice_good") : M(t, "charger.advice_set", {
			app: a,
			from: O(i.start) ?? "",
			to: O(i.end) ?? ""
		})}</span
            >
            <span class="small"
              >${o ? M(t, "charger.advice_good_sub", { time: O(e.ready_by) ?? "" }) : M(t, "charger.advice_sub", {
			saving: j(i.saving_eur ?? 0, n),
			energy: D(i.kwh, n) ?? "",
			cost: j(i.cost_eur, n)
		})}</span
            >
          </div>` : x}
      ${s || e.power_estimate_w != null ? y`<div class="pv">
            <span class="muted small">${M(t, "charger.power")}</span>
            <span class="power-row"
              >${s ? y`<b>${s}</b> <span class="muted small">${M(t, "charger.assumed")}</span>` : x}
              ${e.power_estimate_w == null ? x : y`<span class="muted small"
                      >${M(t, "charger.measured", { power: E(e.power_estimate_w, n) ?? "" })}</span
                    ><button class="small-btn" ?disabled=${this.busy} @click=${() => this.act(() => xi(this.hass, e.id))}>
                      ${M(t, "charger.accept")}
                    </button>`}</span
            >
          </div>` : x}
      <span class="muted small">${M(t, "charger.external_note")}</span>
      ${this.data?.shadow ? y`<span class="muted small">${M(t, "shadow_mode.external")}</span>` : x}
    `;
	}
	note(e, t, n, r) {
		let i = n.goal === null ? "" : n.goal_unit === "%" ? `${n.goal}%` : D(n.goal, this.locale) ?? "";
		return y`<div class="note ${t}">
      ${M(this.language, e, {
			goal: i,
			time: r ?? ""
		})}
    </div>`;
	}
	stats(e) {
		let t = this.language, n = this.locale, r = [], i = (e, t) => {
			t && r.push(y`<div class="stat"><span class="muted small">${e}</span><span class="value">${t}</span></div>`);
		};
		return i(M(t, "charger.remaining"), D(e.remaining_kwh, n)), e.mode === "plan" && (i(M(t, "charger.planned"), D(e.planned_kwh, n)), i(M(t, "charger.cost"), e.cost_eur === null ? null : j(e.cost_eur, n)), e.reachable !== null && i(M(t, "charger.on_time"), M(t, e.reachable ? "charger.yes" : "charger.no"))), r.length ? y`<div class="stats">${r}</div>` : x;
	}
	ticks(e) {
		let t = Date.parse(e.now), n = Date.parse(e.horizon_end), r = [y`<span style="left:0">${M(this.language, "label.now")}</span>`], i = new Date(t);
		i.setMinutes(0, 0, 0), i.setHours(Math.ceil((i.getHours() + 1) / 6) * 6);
		for (let e = i.getTime(); e < n; e += 216e5) {
			let i = (e - t) / (n - t);
			i > .08 && i < .86 && r.push(y`<span class="mid" style="left:${i * 100}%">${ct(e, this.locale)}</span>`);
		}
		return r.push(y`<span style="right:0">${ct(n, this.locale)}</span>`), r;
	}
	static {
		this.styles = [
			ot,
			P,
			o`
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
      .window .big {
        font-size: 26px;
      }
      .window,
      .pv {
        display: grid;
        gap: 2px;
      }
      .power .pv .big {
        font-size: 28px;
      }
      .good {
        color: var(--z-good-text);
      }
      .own-sun {
        font-size: 18px;
        font-weight: 600;
      }
      .power-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px 14px;
        font-size: 17px;
      }
      .cars {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .cars .muted {
        margin-right: 4px;
      }
      .pill {
        min-height: 32px;
        padding: 0 12px;
        border-radius: 999px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        font-size: 13px;
        cursor: pointer;
      }
      .pill.on {
        border: 2px solid var(--z-accent);
        background: var(--z-info-bg);
        color: var(--z-info-text);
        font-weight: 600;
      }
      .advice {
        display: grid;
        gap: 4px;
        padding: 12px 14px;
        border-radius: 12px;
        background: var(--z-info-bg);
        color: var(--z-info-text);
      }
      .advice.good {
        background: var(--z-good-bg);
        color: var(--z-good-text);
      }
      .advice-label {
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.02em;
        text-transform: uppercase;
      }
      .advice-main {
        font: 600 20px var(--z-font-head);
      }
      .cloud {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      [hidden] {
        display: none !important;
      }
      .span.app,
      .swatch.app {
        background: transparent;
        border: 2px dashed var(--z-muted);
        box-sizing: border-box;
      }
      .span.advice-span,
      .swatch.advice-span {
        background: transparent;
        border: 2px solid var(--z-good-text);
        box-sizing: border-box;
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
          :host([compact]) {
        display: grid;
        gap: 8px;
        padding: 10px 0;
        border-top: 1px solid var(--z-border);
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px 12px;
      }
      button.what {
        flex: 1 1 260px;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 0;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .lines {
        display: grid;
        gap: 2px;
        min-width: 0;
        flex: 1;
      }
      .name {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
      }
      .name b {
        font-weight: 600;
      }
      .name .chip {
        padding: 3px 10px;
        font-size: 12px;
      }
      .track.thin {
        display: block;
        height: 6px;
        max-width: 360px;
        margin-top: 4px;
      }
      .track.thin .fill {
        display: block;
        background: var(--z-k-charger-fg);
      }
      .acts {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        margin-left: auto;
      }
      .seg {
        display: inline-flex;
        gap: 2px;
        padding: 3px;
        border-radius: 12px;
        border: 1px solid var(--z-border);
        background: var(--z-bg);
      }
      .seg .mode {
        min-height: 36px;
        padding: 0 12px;
        border: 0;
        border-radius: 9px;
      }
      .seg .mode.on {
        background: var(--z-accent);
        color: var(--z-on-accent);
        font-weight: 600;
      }
      .details {
        margin-left: 44px;
        padding: 12px 14px;
        border-radius: 12px;
        border: 1px solid var(--z-border);
        background: var(--z-bg);
        display: grid;
        gap: 10px;
      }
      @media (max-width: 600px) {
        .details {
          margin-left: 0;
        }
        .acts {
          margin-left: 0;
        }
      }
`
		];
	}
};
I([C({ attribute: !1 })], Z.prototype, "hass", void 0), I([C({ attribute: !1 })], Z.prototype, "language", void 0), I([C({ attribute: !1 })], Z.prototype, "data", void 0), I([C({ attribute: !1 })], Z.prototype, "charger", void 0), I([C({
	type: Boolean,
	reflect: !0
})], Z.prototype, "dark", void 0), I([C({
	type: Boolean,
	reflect: !0
})], Z.prototype, "compact", void 0), I([w()], Z.prototype, "busy", void 0), I([w()], Z.prototype, "open", void 0), I([w()], Z.prototype, "error", void 0), I([w()], Z.prototype, "adjusting", void 0), I([w()], Z.prototype, "chosen", void 0), Z = I([k("zephyr-control-charger")], Z);
function ji(e, t, n) {
	let r = e.next;
	if (!r) return "";
	let i = [];
	return r.not_before && i.push(M(t, "charger.row.from", { time: A(r.not_before, n) ?? "" })), r.ready_by && i.push(M(t, "charger.row.ready_short", { time: A(r.ready_by, n) ?? "" })), r.goal != null && i.push(e.goal_unit === "%" ? M(t, "charger.goal_soc", { n: r.goal }) : M(t, "charger.goal_kwh", { n: r.goal })), r.fixed_current != null && i.push(M(t, "charger.row.amps", { a: r.fixed_current })), M(t, "charger.row.next", { parts: i.join(" · ") });
}
// src/evcc-rules.ts
function Mi(e) {
	if (e.state === "unreachable") return {
		key: "evcc.state.unreachable",
		tone: "bad"
	};
	if (e.battery_control) return {
		key: "evcc.state.two_controllers",
		tone: "warn"
	};
	if (e.charging && e.state === "solar") return {
		key: "evcc.state.charging_solar",
		tone: "good"
	};
	if (e.charging) return {
		key: "evcc.state.charging",
		tone: "good"
	};
	switch (e.state) {
		case "no_car": return {
			key: "evcc.state.no_car",
			tone: "neutral"
		};
		case "off": return {
			key: "evcc.state.off",
			tone: "neutral"
		};
		case "planned": return {
			key: "evcc.state.planned",
			tone: "info"
		};
		case "solar": return {
			key: "evcc.state.solar",
			tone: "neutral"
		};
		case "now": return {
			key: "evcc.state.now",
			tone: "info"
		};
	}
	return {
		key: "evcc.state.idle",
		tone: "neutral"
	};
}
function Ni(e) {
	return e ? `evcc.mode.${e}` : null;
}
function Pi(e) {
	return et((e.blocks ?? []).map((e) => ({
		start: e.start,
		end: e.end,
		power_w: e.power_w ?? 0
	})));
}
function Fi(e) {
	let t = [];
	return e.state === "unreachable" ? (t.push({
		key: e.reason === "loadpoint_not_found" ? "evcc.note.loadpoint_not_found" : "evcc.note.unreachable",
		tone: "bad"
	}), t) : (e.battery_control && t.push({
		key: "evcc.note.battery_control",
		tone: "warn"
	}), e.state === "solar" && t.push({
		key: "evcc.note.solar",
		tone: "info"
	}), e.reason === "no_fixed_blocks" && t.push({
		key: "evcc.note.no_fixed_blocks",
		tone: "info"
	}), t);
}
// src/evcc.ts
function Ii(e, t, n) {
	return `${Date.parse(e.start) <= t ? n : O(e.start) ?? ""} – ${O(e.end) ?? ""}`;
}
var Q = class extends S {
	constructor(...e) {
		super(...e), this.language = "en", this.evcc = null, this.now = "", this.dark = !1, this.compact = !1, this.open = !1;
	}
	get locale() {
		return F(this.hass, this.language);
	}
	render() {
		let e = this.evcc;
		if (!e) return x;
		let t = this.language, n = this.locale, r = Date.parse(this.now || (/* @__PURE__ */ new Date()).toISOString()), i = Mi(e), a = [];
		if (e.state === "unreachable") a.push(M(t, "evcc.no_answer"));
		else {
			a.push(M(t, "evcc.steers_itself"));
			let n = Ni(e.evcc_mode);
			if (n) {
				let r = M(t, n);
				a.push(M(t, "evcc.mode_is", { mode: r === n ? e.evcc_mode ?? "" : r }));
			}
			e.connected && a.push(M(t, "evcc.car_connected"));
		}
		let o = Pi(e).filter((e) => Date.parse(e.end) > r), s = o.map((e) => Ii(e, r, M(t, "evcc.now_word"))).join(` ${M(t, "charger.and")} `), c = O(e.plan_time), l = e.feedback?.saving_eur, u = [];
		if (e.state !== "unreachable" && (e.charging || e.connected) && u.push([
			M(t, "evcc.power_now"),
			E(e.power_w ?? 0, n) ?? "",
			!1
		]), c && o.length && u.push([
			M(t, "evcc.ready"),
			c,
			!1
		]), l != null && l > 0 && u.push([
			M(t, "evcc.saved"),
			j(l, n),
			!0
		]), this.compact) {
			let n = [...a];
			s && n.push(M(t, "charger.row.charges", { time: s }));
			let r = Fi(e);
			return y`<button
          type="button"
          class="what"
          aria-expanded=${this.open ? "true" : "false"}
          @click=${() => this.open = !this.open}
        >
          ${N("charger", 32)}
          <span class="lines">
            <span class="name"><b>${e.name}</b><span class="chip ${i.tone}">${M(t, i.key)}</span></span>
            <span class="muted small">${n.join(" · ")}</span>
          </span>
        </button>
        ${r.filter((e) => e.tone !== "info").map((e) => y`<div class="note ${e.tone}">${M(t, e.key)}</div>`)}
        ${this.open ? y`<div class="details">
              ${u.length ? y`<div class="stats">
                    ${u.map(([e, t, n]) => y`<div class="stat"><span class="muted small">${e}</span><span class="value ${n ? "good" : ""}">${t}</span></div>`)}
                  </div>` : x}
              ${(e.conflicts ?? []).map((e) => y`<div class="note warn">
                  ${M(t, "evcc.note.grid_limit", {
				from: O(e.start) ?? "",
				to: O(e.end) ?? ""
			})}
                </div>`)}
              ${r.filter((e) => e.tone === "info").map((e) => y`<div class="note">${M(t, e.key)}</div>`)}
              ${e.state === "no_car" ? y`<span class="muted small">${M(t, "evcc.no_car")}</span>` : x}
              ${e.state === "unreachable" ? x : y`<span class="muted small">${M(t, "evcc.not_steered")}</span>`}
            </div>` : x}`;
		}
		return y`<section class="card">
      <div class="head">
        ${N("charger")}
        <div class="title">
          <h2>${e.name}</h2>
          <span class="muted small">${a.join(" · ")}</span>
        </div>
        <span class="chip ${i.tone}">${M(t, i.key)}</span>
      </div>
      ${Fi(e).filter((e) => e.tone !== "info").map((e) => y`<div class="note ${e.tone}">${M(t, e.key)}</div>`)}
      ${s ? y`<div class="window">
            <span class="muted small">${M(t, "evcc.charges")}</span>
            <span class="big">${s}${e.planned_kwh == null ? "" : ` · ${D(e.planned_kwh, n)}`}</span>
          </div>` : x}
      ${u.length ? y`<div class="stats">
            ${u.map(([e, t, n]) => y`<div class="stat"><span class="muted small">${e}</span><span class="value ${n ? "good" : ""}">${t}</span></div>`)}
          </div>` : x}
      ${(e.conflicts ?? []).map((e) => y`<div class="note warn">
          ${M(t, "evcc.note.grid_limit", {
			from: O(e.start) ?? "",
			to: O(e.end) ?? ""
		})}
        </div>`)}
      ${Fi(e).filter((e) => e.tone === "info").map((e) => y`<div class="note">${M(t, e.key)}</div>`)}
      ${e.state === "no_car" ? y`<span class="muted small">${M(t, "evcc.no_car")}</span>` : x}
      ${e.state === "unreachable" ? x : y`<span class="muted small">${M(t, "evcc.not_steered")}</span>`}
    </section>`;
	}
	static {
		this.styles = [P, o`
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
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
      }
      .window {
        display: grid;
        gap: 2px;
      }
      .big {
        font: 600 26px var(--z-font-head);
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
      .good {
        color: var(--z-good-text);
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
          :host([compact]) {
        display: grid;
        gap: 8px;
        padding: 10px 0;
        border-top: 1px solid var(--z-border);
        color: var(--z-text);
        font-family: var(--z-font);
      }
      button.what {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        padding: 0;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .lines {
        display: grid;
        gap: 2px;
        min-width: 0;
        flex: 1;
      }
      .name {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
      }
      .name b {
        font-weight: 600;
      }
      .name .chip {
        padding: 3px 10px;
        font-size: 12px;
      }
      .details {
        margin-left: 44px;
        padding: 12px 14px;
        border-radius: 12px;
        border: 1px solid var(--z-border);
        background: var(--z-bg);
        display: grid;
        gap: 10px;
      }
      @media (max-width: 600px) {
        .details {
          margin-left: 0;
        }
      }
`];
	}
};
I([C({ attribute: !1 })], Q.prototype, "hass", void 0), I([C({ attribute: !1 })], Q.prototype, "language", void 0), I([C({ attribute: !1 })], Q.prototype, "evcc", void 0), I([C({ attribute: !1 })], Q.prototype, "now", void 0), I([C({
	type: Boolean,
	reflect: !0
})], Q.prototype, "dark", void 0), I([C({
	type: Boolean,
	reflect: !0
})], Q.prototype, "compact", void 0), I([w()], Q.prototype, "open", void 0), Q = I([k("zephyr-control-evcc")], Q);
// src/charge-list.ts
var Li = class extends S {
	constructor(...e) {
		super(...e), this.language = "en", this.data = null, this.dark = !1;
	}
	render() {
		let e = this.data, t = (e?.unusable ?? []).filter((e) => e.kind === "charger");
		return !e || !e.chargers?.length && !e.evcc?.length && !t.length ? x : y`<section class="card">
      <h2>${M(this.language, "charging.title")}</h2>
      ${(e.chargers ?? []).map((t) => y`<zephyr-control-charger
          compact
          .hass=${this.hass}
          .language=${this.language}
          .data=${e}
          .charger=${t}
          ?dark=${this.dark}
        ></zephyr-control-charger>`)}
      ${(e.evcc ?? []).map((t) => y`<zephyr-control-evcc
          compact
          .hass=${this.hass}
          .language=${this.language}
          .evcc=${t}
          .now=${e.now}
          ?dark=${this.dark}
        ></zephyr-control-evcc>`)}
      ${t.map((e) => y`<div class="broken">
          <div class="what">
            <span class="name">${e.name} <span class="chip bad">${M(this.language, "unusable.chip")}</span></span>
            <span class="muted small">${ft(this.language, e.error)}</span>
          </div>
          <button @click=${() => this.dispatchEvent(new CustomEvent("open-settings", {
			bubbles: !0,
			composed: !0
		}))}>
            ${M(this.language, "unusable.fix")}
          </button>
        </div>`)}
    </section>`;
	}
	static {
		this.styles = [P, o`
      :host {
        display: block;
      }
      .card {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 16px 18px 8px;
        display: grid;
        color: var(--z-text);
        font-family: var(--z-font);
      }
      .broken {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 0;
        border-top: 1px solid var(--z-border);
      }
      .broken .what {
        display: grid;
        gap: 2px;
        flex: 1;
      }
      .broken .name {
        font-weight: 600;
      }
      .chip.bad {
        font-size: 12px;
        font-weight: 500;
        margin-left: 6px;
        padding: 2px 10px;
        border-radius: 999px;
        background: var(--z-bad-bg, rgba(220, 80, 80, 0.18));
        color: var(--z-bad, #e57373);
      }
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
      }
      button {
        font: inherit;
        color: var(--z-text);
        background: transparent;
        border: 1px solid var(--z-border);
        border-radius: 8px;
        padding: 6px 12px;
        cursor: pointer;
      }
      h2 {
        margin: 0 0 10px;
        font-size: 17px;
        font-weight: 600;
      }
    `];
	}
};
I([C({ attribute: !1 })], Li.prototype, "hass", void 0), I([C({ attribute: !1 })], Li.prototype, "language", void 0), I([C({ attribute: !1 })], Li.prototype, "data", void 0), I([C({
	type: Boolean,
	reflect: !0
})], Li.prototype, "dark", void 0), Li = I([k("zephyr-control-charge-list")], Li);
// src/logo.ts
var Ri = "M7.49 20.82C7.49 20.80 8.19 19.78 8.72 19.03C9.95 17.30 11.04 15.73 11.20 15.46C11.22 15.42 11.16 15.41 10.83 15.43C9.35 15.51 8.52 15.56 8.36 15.56L8.18 15.56L8.30 15.41C8.41 15.27 8.92 14.62 10.90 12.10L11.51 11.31L12.59 10.73C14.08 9.94 15.54 9.18 15.58 9.18C15.62 9.18 14.06 11.25 12.81 12.85L12.24 13.59L13.96 13.60L15.69 13.62L14.68 14.58C11.88 17.25 7.47 21.07 7.49 20.82ZM20.20 20.70C19.98 20.62 19.80 20.48 19.70 20.32L19.61 20.16L17.30 20.16L14.99 20.16L14.90 20.05C14.77 19.91 14.78 19.76 14.91 19.63L15.01 19.53L17.31 19.53L19.62 19.53L19.69 19.40C19.99 18.81 20.88 18.78 21.20 19.35L21.31 19.53L22.09 19.53L22.86 19.53L22.95 19.62C23.07 19.74 23.07 19.94 22.94 20.07L22.85 20.16L22.08 20.16L21.31 20.16L21.24 20.28C21.05 20.64 20.57 20.83 20.20 20.70ZM17.01 18.71C16.81 18.65 16.63 18.51 16.51 18.31L16.40 18.14L15.65 18.14C14.91 18.14 14.91 18.14 14.82 18.05C14.66 17.89 14.67 17.66 14.85 17.53C14.94 17.46 15.01 17.46 15.69 17.45L16.43 17.43L16.52 17.28C16.78 16.88 17.32 16.75 17.76 16.98C17.91 17.06 18.10 17.25 18.14 17.37C18.16 17.44 18.18 17.44 20.51 17.45L22.87 17.46L22.97 17.57C23.11 17.73 23.11 17.90 22.97 18.03L22.87 18.14L20.53 18.14L18.20 18.14L18.15 18.24C18.00 18.61 17.44 18.85 17.01 18.71ZM20.17 16.59C19.90 16.49 19.62 16.23 19.62 16.09C19.62 16.05 19.09 16.04 17.35 16.04C15.86 16.04 15.06 16.03 15.01 16.01C14.79 15.89 14.80 15.49 15.03 15.39C15.10 15.36 15.70 15.35 17.35 15.35L19.57 15.35L19.69 15.16C19.88 14.87 20.08 14.77 20.45 14.77C20.82 14.77 21.03 14.87 21.22 15.16L21.33 15.33L22.10 15.35L22.87 15.36L22.95 15.46C23.07 15.61 23.07 15.81 22.93 15.94L22.83 16.04L22.08 16.04L21.34 16.04L21.24 16.20C21.02 16.55 20.55 16.72 20.17 16.59ZM5.90 13.92C5.38 13.87 4.80 13.71 4.34 13.48C4.07 13.34 3.72 13.14 3.72 13.11C3.72 13.10 3.87 13.12 4.06 13.14C4.60 13.22 5.80 13.18 6.44 13.07C7.36 12.91 8.45 12.58 9.32 12.21C9.54 12.11 9.74 12.04 9.75 12.05C9.79 12.10 8.86 12.96 8.55 13.17C7.69 13.76 6.84 14.00 5.90 13.92ZM18.42 13.02C17.04 12.82 16.00 11.89 15.90 10.77C15.80 9.59 16.92 8.55 18.05 8.78L18.16 8.80L17.93 9.04C17.54 9.44 17.39 9.91 17.50 10.33C17.82 11.48 19.41 11.67 20.46 10.68C21.05 10.12 21.34 9.44 21.34 8.57C21.34 6.10 18.67 4.51 15.79 5.26C14.97 5.47 14.36 5.78 11.91 7.23C10.57 8.02 9.70 8.47 8.79 8.84C6.40 9.82 4.06 9.89 2.43 9.05C2.08 8.87 1.66 8.59 1.63 8.52C1.62 8.49 1.63 8.48 1.66 8.49C1.76 8.56 2.53 8.76 2.99 8.84C5.22 9.24 7.42 8.83 9.49 7.64C10.26 7.20 10.97 6.70 12.05 5.83C14.38 3.96 15.79 3.34 17.68 3.34C20.68 3.35 22.82 5.41 22.92 8.39C23.00 10.89 21.23 12.97 18.97 13.03C18.72 13.03 18.47 13.03 18.42 13.02ZM4.64 12.24C3.78 12.15 2.85 11.89 2.10 11.51C1.65 11.29 1.04 10.90 1.08 10.86C1.09 10.85 1.22 10.88 1.38 10.92C3.11 11.36 5.30 11.19 7.55 10.44C8.91 9.99 9.99 9.49 12.63 8.11C15.63 6.53 17.13 6.13 18.56 6.55C19.86 6.92 20.62 8.03 20.33 9.12C20.22 9.57 19.80 10.06 19.46 10.17C19.39 10.19 19.39 10.18 19.48 9.99C19.92 9.11 19.36 8.17 18.22 7.86C17.90 7.78 17.03 7.78 16.62 7.86C15.57 8.09 14.35 8.64 11.81 10.03C8.25 11.98 6.71 12.45 4.64 12.24Z", zi = 6e4, Bi = 2e3, Vi = 1e4, Hi = [1e3, 4e3], Ui = y`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></svg>`, Wi = y`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>`;
function Gi(e, t) {
	let n = Math.floor(e / 60), r = e % 60;
	return n ? M(t, "overview.hm", {
		h: n,
		m: r
	}) : M(t, "overview.m", { m: r });
}
var $ = class extends S {
	constructor(...e) {
		super(...e), this.narrow = !1, this.data = null, this.status = "loading", this.planning = null, this.tab = "appliances", this.adding = !1, this.shadowBusy = !1, this.planView = { kind: "unknown" }, this.planViewAsked = 0, this.off = new Set(Mt()), this.subscribing = !1, this.since = null, this.onPrefs = () => this.requestUpdate(), this.onChanged = () => {
			for (let e of Hi) window.setTimeout(() => void this.resubscribe(), e);
		};
	}
	get language() {
		return wt(this.hass);
	}
	get locale() {
		return F(this.hass, this.language);
	}
	get dark() {
		return Tt(this.hass);
	}
	connectedCallback() {
		super.connectedCallback(), this.setAttribute("data-build", Dt), this.addEventListener(pi, this.onChanged), window.addEventListener(gt, this.onPrefs), window.addEventListener("storage", this.onPrefs), this.hass && this.subscribe();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.removeEventListener(pi, this.onChanged), window.removeEventListener(gt, this.onPrefs), window.removeEventListener("storage", this.onPrefs), window.clearTimeout(this.retry), window.clearTimeout(this.planViewTimer), this.unsub?.(), this.unsub = void 0;
	}
	shouldUpdate(e) {
		return !(this.off.has("hass") && this.data && e.size === 1 && e.has("hass"));
	}
	updated(e) {
		this.toggleAttribute("dark", this.dark), e.has("hass") && !this.unsub && !this.subscribing && !this.retry && this.subscribe();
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
		if (!this.hass || this.off.has("planview") || this.planView.kind === "unsupported" || Un(this.data)) return;
		let t = Date.now();
		if (!e && t - this.planViewAsked < 3e4) return;
		this.planViewAsked = t;
		let n = await Hn(this.hass);
		(n.kind !== "unknown" || this.planView.kind !== "ok") && (this.planView = n), window.clearTimeout(this.planViewTimer), n.kind !== "unsupported" && (this.planViewTimer = window.setTimeout(() => void this.loadPlanView(!0), 3e5));
	}
	async subscribe() {
		let e = this.hass?.connection;
		if (!(!e || this.unsub || this.subscribing)) {
			this.subscribing = !0;
			try {
				this.unsub = await e.subscribeMessage((e) => {
					this.off.has("live") && this.data || (this.data = e, this.status = "ok", this.since = null, this.loadPlanView());
				}, { type: "zephyr_control/subscribe" });
			} catch (e) {
				let t = Date.now();
				this.since ??= t;
				let n = t - this.since < zi;
				this.status = Ge(e) === "not_loaded" && !n ? "not_loaded" : "reloading", this.retry = window.setTimeout(() => {
					this.retry = void 0, this.subscribe();
				}, n ? Bi : Vi);
			} finally {
				this.subscribing = !1;
			}
		}
	}
	dear(e) {
		let t = Un(e) ?? (this.planView.kind === "ok" ? this.planView.view : null);
		return t ? jr(t.quarters, this.hass?.config?.time_zone ?? "UTC", e.now) : [];
	}
	pricesPlan(e, t) {
		let n = Un(t) ?? (this.planView.kind === "ok" ? this.planView.view : null), r = er(t);
		return n ? y`<zephyr-control-prices-plan
        ?dark=${this.dark}
        .view=${Gn(n, this.hass?.config?.time_zone ?? "UTC")}
        .uiLang=${e}
        .locale=${this.locale}
        .timeZone=${this.hass?.config?.time_zone ?? "UTC"}
        .narrow=${this.narrow}
        .lanes=${r}
        .planned=${tr(r)}
        @plan-appliance=${(e) => this.planning = e.detail.id}
      ></zephyr-control-prices-plan>` : y`<zephyr-control-timeline
      ?dark=${this.dark}
      .hass=${this.hass}
      .language=${e}
      .data=${t}
      @plan-appliance=${(e) => this.planning = e.detail.id}
    ></zephyr-control-timeline>`;
	}
	render() {
		let e = this.language, t = this.data?.link.state, n = this.data?.appliances.find((e) => e.id === this.planning);
		return y`
      <header>
        <ha-menu-button
          .hass=${this.hass}
          .narrow=${this.narrow}
        ></ha-menu-button>
        <h1>${M(e, "title")}</h1>
        <nav>
          <button
            class="tab ${this.tab === "appliances" ? "on" : ""}"
            aria-pressed=${this.tab === "appliances" ? "true" : "false"}
            @click=${() => this.tab = "appliances"}
          >
            ${M(e, "tabs.overview")}
          </button>
          <button
            class="tab ${this.tab === "settings" ? "on" : ""}"
            aria-pressed=${this.tab === "settings" ? "true" : "false"}
            @click=${() => this.tab = "settings"}
          >
            ${Ui}${M(e, "tabs.settings")}
          </button>
        </nav>
        ${t === "ok" ? y`<span class="link" title=${M(e, "link.ok")}
              ><span class="dot"></span
              ><span class="link-text">${M(e, "link.ok")}</span></span
            >` : x}
      </header>
      <main>
        ${kt(this.panel?.config?.build) ? this.staleBanner(e) : x}
        ${this.data?.shadow ? this.shadowBanner(e) : x}
        ${this.tab === "settings" ? y`<zephyr-control-settings
              .hass=${this.hass}
              .language=${e}
              .data=${this.data}
              .controlVersion=${this.panel?.config?.version ?? null}
              .adding=${this.adding}
              ?dark=${this.dark}
              @dialog-closed=${() => {
			this.adding && (this.adding = !1, this.tab = "appliances");
		}}
            ></zephyr-control-settings>` : this.body(e)}
      </main>
      ${n ? y`<zephyr-control-plan-dialog
            .hass=${this.hass}
            .appliance=${n}
            .language=${e}
            ?dark=${this.dark}
            @closed=${() => this.planning = null}
          ></zephyr-control-plan-dialog>` : x}
    `;
	}
	body(e) {
		let t = this.data;
		if (!t) {
			let t = this.status === "not_loaded" ? M(e, "not_loaded") : this.status === "reloading" ? M(e, "reloading") : M(e, "loading");
			return y`<div class="note ${this.status === "not_loaded" ? "bad" : ""}">
        ${t}
      </div>`;
		}
		if (!t.appliances.length && !t.chargers?.length && !t.climates?.length && !t.evcc?.length) return this.empty(e);
		let n = (t.climates ?? []).filter((e) => !kr(e));
		return y`
      ${this.status === "reloading" ? y`<div class="note">${M(e, "reloading")}</div>` : x}
      ${t.link.state === "ok" ? x : y`<div class="note bad">${M(e, `link.${t.link.state}`)}</div>`}
      ${this.off.size ? y`<div class="note">${M(e, "test_off")}: ${[...this.off].join(", ")}</div>` : x}
      ${this.off.has("summary") ? x : this.summary(e, t)}
      ${this.off.has("chart") ? x : this.pricesPlan(e, t)}
      ${this.off.has("charge") ? x : y`<zephyr-control-charge-list
        .hass=${this.hass}
        .language=${e}
        .data=${t}
        ?dark=${this.dark}
        @open-settings=${() => this.tab = "settings"}
      ></zephyr-control-charge-list>`}
      ${this.off.has("ready") ? x : y`<zephyr-control-ready
        .hass=${this.hass}
        .language=${e}
        .appliances=${t.appliances}
        ?dark=${this.dark}
        @plan-appliance=${(e) => this.planning = e.detail.id}
      ></zephyr-control-ready>`}

      ${this.off.has("climate") ? x : y`<zephyr-control-climate-list
        .hass=${this.hass}
        .language=${e}
        .climates=${(t.climates ?? []).filter(kr)}
        .now=${t.now}
        .dear=${this.dear(t)}
        ?dark=${this.dark}
      ></zephyr-control-climate-list>`}
      ${!this.off.has("climate") && n.length ? y`<div class="grid">
              ${n.map((n) => y`<zephyr-control-climate
                  .hass=${this.hass}
                  .language=${e}
                  .climate=${n}
                  .now=${t.now}
                  ?dark=${this.dark}
                ></zephyr-control-climate>`)}
            </div>` : x}
      ${this.off.has("log") ? x : y`<zephyr-control-log ?dark=${this.dark} .hass=${this.hass} .language=${e} .data=${t}></zephyr-control-log>`}
    `;
	}
	summary(e, t) {
		let n = this.locale, r = Date.now(), { now: i, next: a } = Vt(t), o = t.chargers?.[0], s = [], c = (e, t, n, r = !1) => y`<div class="tile">
        <span class="muted small">${e}</span>
        <span class="tile-value ${r ? "good" : ""}">${t}</span>
        ${n ? y`<span class="muted small">${n}</span>` : x}
      </div>`;
		if (i) {
			let t = zt(i.planned_finish, r);
			s.push(c(M(e, "overview.now"), i.name, t === null ? M(e, "state.running") : M(e, "overview.running_left", { time: Gi(t, e) })));
		} else o?.state === "charging" && s.push(c(M(e, "overview.now"), o.name, `${M(e, o.shadow ? "shadow_mode.would_charge_window" : "charger.state.charging")}${o.power_w ? ", " + E(o.power_w, n) : ""}`));
		if (a) {
			let t = A(a.planned_start ?? null, n), r = A(a.window_start, n);
			s.push(c(M(e, "overview.next"), t ? `${a.name} ${t}` : a.name, t ? a.planned_finish ? M(e, "overview.ready_at", { time: A(a.planned_finish, n) ?? "" }) : null : r ? M(e, "overview.from", { time: r }) : null));
		}
		let l = t.today?.saved_eur;
		return l == null ? t.today?.cost_eur != null && s.push(c(M(e, "overview.today"), j(t.today.cost_eur, n), null)) : s.push(c(M(e, "overview.saved_today"), j(l, n), M(e, "overview.vs_now"), !0)), s.length ? y`<div class="tiles" style="--n:${s.length}">${s}</div>` : y``;
	}
	empty(e) {
		let t = !!this.hass?.user?.is_admin;
		return y`<div class="empty">
      <svg width="72" height="72" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" fill-rule="evenodd" d=${Ri} />
      </svg>
      <h2>${M(e, "empty_title")}</h2>
      <p>${M(e, "empty_text")}</p>
      ${t ? y`<button
            class="main"
            @click=${() => {
			this.adding = !0, this.tab = "settings";
		}}
          >
            ${Wi}${M(e, "settings.add")}
          </button>` : y`<p class="muted">${M(e, "empty_ask_admin")}</p>`}
    </div>`;
	}
	staleBanner(e) {
		return y`<div class="note bad stale" role="alert">
      <span
        >${M(e, "panel_stale", {
			version: this.panel?.config?.version ?? "",
			panel: Ot,
			disk: this.panel?.config?.build ?? ""
		})}</span
      >
      <button @click=${() => location.reload()}>${M(e, "reload_page")}</button>
    </div>`;
	}
	shadowBanner(e) {
		return y`<div class="shadow-bar" role="status">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" />
      </svg>
      <span class="shadow-text"><b>${M(e, "shadow_mode.on")}</b><span>${M(e, "shadow_mode.explain")}</span></span>
      <button ?disabled=${this.shadowBusy} @click=${() => this.shadowOff()}>${M(e, "shadow_mode.turn_off")}</button>
    </div>`;
	}
	async shadowOff() {
		if (this.hass) {
			this.shadowBusy = !0;
			try {
				await it(this.hass, !1);
			} catch (e) {
				console.error("zephyr_control: shadow off failed", T(e));
			} finally {
				this.shadowBusy = !1;
			}
		}
	}
	static {
		this.styles = [
			ot,
			P,
			o`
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
      .chargers {
        display: grid;
        gap: 16px;
        align-items: start;
      }
      .chargers.two {
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr));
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
      .shadow-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px 16px;
        padding: 12px 16px;
        border-radius: 12px;
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
        border: 1px solid color-mix(in srgb, var(--z-warn-text) 25%, transparent);
      }
      .shadow-text {
        flex: 1;
        min-width: 200px;
        display: grid;
        gap: 2px;
        font-size: 13px;
      }
      .shadow-text b {
        font-size: 15px;
      }
      .shadow-bar button {
        min-height: 40px;
        padding: 0 14px;
        border-radius: 10px;
        border: 1px solid var(--z-warn-text);
        background: transparent;
        color: var(--z-warn-text);
        font: inherit;
        font-weight: 600;
        cursor: pointer;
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
      .note.stale {
        display: flex;
        align-items: center;
        gap: 12px;
        margin: 12px 16px 0;
      }
      .note.stale button {
        flex: none;
        min-height: 36px;
        padding: 0 14px;
        border-radius: 9px;
        border: 1px solid currentColor;
        background: none;
        color: inherit;
        font: inherit;
        font-weight: 600;
        cursor: pointer;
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
    `
		];
	}
};
I([C({ attribute: !1 })], $.prototype, "hass", void 0), I([C({ type: Boolean })], $.prototype, "narrow", void 0), I([C({ attribute: !1 })], $.prototype, "panel", void 0), I([w()], $.prototype, "data", void 0), I([w()], $.prototype, "status", void 0), I([w()], $.prototype, "planning", void 0), I([w()], $.prototype, "tab", void 0), I([w()], $.prototype, "adding", void 0), I([w()], $.prototype, "shadowBusy", void 0), I([w()], $.prototype, "planView", void 0), $ = I([k("zephyr-control-panel")], $);
export { Hi as RESUBSCRIBE_AFTER_MS, $ as ZephyrControlPanel };
