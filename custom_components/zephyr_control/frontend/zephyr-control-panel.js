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
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: f, getOwnPropertySymbols: ee, getPrototypeOf: te } = Object, p = globalThis, ne = p.trustedTypes, re = ne ? ne.emptyScript : "", ie = p.reactiveElementPolyfillSupport, m = (e, t) => e, ae = {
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
}, oe = (e, t) => !l(e, t), se = {
	attribute: !0,
	type: String,
	converter: ae,
	reflect: !1,
	useDefault: !1,
	hasChanged: oe
};
Symbol.metadata ??= Symbol("metadata"), p.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var h = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = se) {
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
		return this.elementProperties.get(e) ?? se;
	}
	static _$Ei() {
		if (this.hasOwnProperty(m("elementProperties"))) return;
		let e = te(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(m("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(m("properties"))) {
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
			let i = (n.converter?.toAttribute === void 0 ? ae : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? ae : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? oe)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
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
h.elementStyles = [], h.shadowRootOptions = { mode: "open" }, h[m("elementProperties")] = /* @__PURE__ */ new Map(), h[m("finalized")] = /* @__PURE__ */ new Map(), ie?.({ ReactiveElement: h }), (p.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/lit-html/lit-html.js
var ce = globalThis, le = (e) => e, ue = ce.trustedTypes, de = ue ? ue.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, fe = "$lit$", g = `lit$${Math.random().toFixed(9).slice(2)}$`, pe = "?" + g, me = `<${pe}>`, _ = document, v = () => _.createComment(""), y = (e) => e === null || typeof e != "object" && typeof e != "function", he = Array.isArray, ge = (e) => he(e) || typeof e?.[Symbol.iterator] == "function", _e = "[ 	\n\f\r]", b = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, ve = /-->/g, ye = />/g, x = RegExp(`>|${_e}(?:([^\\s"'>=/]+)(${_e}*=${_e}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), be = /'/g, xe = /"/g, Se = /^(?:script|style|textarea|title)$/i, Ce = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), S = Ce(1), C = Ce(2), w = Symbol.for("lit-noChange"), T = Symbol.for("lit-nothing"), we = /* @__PURE__ */ new WeakMap(), E = _.createTreeWalker(_, 129);
function Te(e, t) {
	if (!he(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return de === void 0 ? t : de.createHTML(t);
}
var Ee = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = b;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === b ? c[1] === "!--" ? o = ve : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = x) : (Se.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = x) : o = ye : o === x ? c[0] === ">" ? (o = i ?? b, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? x : c[3] === "\"" ? xe : be) : o === xe || o === be ? o = x : o === ve || o === ye ? o = b : (o = x, i = void 0);
		let d = o === x && e[t + 1].startsWith("/>") ? " " : "";
		a += o === b ? n + me : l >= 0 ? (r.push(s), n.slice(0, l) + fe + n.slice(l) + g + d) : n + g + (l === -2 ? t : d);
	}
	return [Te(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, De = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = Ee(t, n);
		if (this.el = e.createElement(l, r), E.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = E.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(fe)) {
					let t = u[o++], n = i.getAttribute(e).split(g), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? Ae : r[1] === "?" ? je : r[1] === "@" ? Me : O
					}), i.removeAttribute(e);
				} else e.startsWith(g) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (Se.test(i.tagName)) {
					let e = i.textContent.split(g), t = e.length - 1;
					if (t > 0) {
						i.textContent = ue ? ue.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], v()), E.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], v());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === pe) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(g, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += g.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = _.createElement("template");
		return n.innerHTML = e, n;
	}
};
function D(e, t, n = e, r) {
	if (t === w) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = y(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = D(e, i._$AS(e, t.values), i, r)), t;
}
var Oe = class {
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
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? _).importNode(t, !0);
		E.currentNode = r;
		let i = E.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new ke(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new Ne(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = E.nextNode(), a++);
		}
		return E.currentNode = _, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, ke = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = T, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
		e = D(this, e, t), y(e) ? e === T || e == null || e === "" ? (this._$AH !== T && this._$AR(), this._$AH = T) : e !== this._$AH && e !== w && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? ge(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== T && y(this._$AH) ? this._$AA.nextSibling.data = e : this.T(_.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = De.createElement(Te(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new Oe(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = we.get(e.strings);
		return t === void 0 && we.set(e.strings, t = new De(e)), t;
	}
	k(t) {
		he(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(v()), this.O(v()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = le(e).nextSibling;
			le(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, O = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = T, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = T;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = D(this, e, t, 0), a = !y(e) || e !== this._$AH && e !== w, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = D(this, r[n + o], t, o), s === w && (s = this._$AH[o]), a ||= !y(s) || s !== this._$AH[o], s === T ? e = T : e !== T && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === T ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, Ae = class extends O {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === T ? void 0 : e;
	}
}, je = class extends O {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== T);
	}
}, Me = class extends O {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = D(this, e, t, 0) ?? T) === w) return;
		let n = this._$AH, r = e === T && n !== T || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== T && (n === T || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, Ne = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		D(this, e);
	}
};
(0, ce.litHtmlPolyfillSupport)?.(De, ke), (ce.litHtmlVersions ??= []).push("3.3.3");
var Pe = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new ke(t.insertBefore(v(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, Fe = globalThis, k = class extends h {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Pe(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return w;
	}
};
k._$litElement$ = !0, k.finalized = !0, Fe.litElementHydrateSupport?.({ LitElement: k }), (0, Fe.litElementPolyfillSupport)?.({ LitElement: k }), (Fe.litElementVersions ??= []).push("4.2.2");
// node_modules/@lit/reactive-element/decorators/property.js
var Ie = {
	attribute: !0,
	type: String,
	converter: ae,
	reflect: !1,
	hasChanged: oe
}, Le = (e = Ie, t, n) => {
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
function A(e) {
	return (t, n) => typeof n == "object" ? Le(e, t, n) : ((e, t, n) => {
		let r = t.hasOwnProperty(n);
		return t.constructor.createProperty(n, e), r ? Object.getOwnPropertyDescriptor(t, n) : void 0;
	})(e, t, n);
}
// node_modules/@lit/reactive-element/decorators/state.js
function j(e) {
	return A({
		...e,
		state: !0,
		attribute: !1
	});
}
// src/appliances.ts
function Re(e) {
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
function ze(e) {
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
function Be(e, t) {
	if (!e) return null;
	let n = Date.parse(e);
	return Number.isNaN(n) || n <= t ? null : Math.ceil((n - t) / 6e4);
}
var Ve = /* @__PURE__ */ new Set([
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
function He(e) {
	if (!e) return null;
	let t = e.split(":").map((e) => e.trim());
	for (let e of t.reverse()) if (Ve.has(e)) return e;
	return null;
}
// src/api.ts
function Ue(e) {
	return e && typeof e == "object" && "code" in e ? String(e.code) : null;
}
function M(e) {
	return e && typeof e == "object" && "message" in e ? String(e.message) : String(e);
}
// src/charger-rules.ts
var We = [
	"plan",
	"now",
	"solar",
	"off"
];
function Ge(e) {
	switch (e.state) {
		case "charging":
		case "done": return e.mode === "solar" && e.state === "charging" ? "info" : "good";
		case "connected": return "info";
		case "blocked": return "bad";
		default: return "neutral";
	}
}
function Ke(e) {
	return e.mode === "solar" && (e.state === "charging" || e.state === "connected") ? "charger.state.solar" : `charger.state.${e.state}`;
}
var qe = {
	grid_limit: "warn",
	no_headroom: "warn",
	other_captain: "warn",
	charger_smart_mode: "info",
	evcc_found: "info",
	plan_failed: "bad"
};
function Je(e) {
	let t = [], n = e.reason?.split(":")[0].trim();
	return n && n in qe && t.push({
		key: `charger.reason.${n}`,
		tone: qe[n]
	}), e.continuous && e.state !== "idle" && t.push({
		key: "charger.continuous",
		tone: "info"
	}), e.reachable === !1 && e.state !== "idle" && e.mode === "plan" && t.push({
		key: "charger.unreachable",
		tone: "bad"
	}), t;
}
function Ye(e) {
	if (e.charged_kwh === null || e.remaining_kwh === null) return null;
	let t = e.charged_kwh + e.remaining_kwh;
	return t <= 0 ? e.charged_kwh > 0 ? 100 : null : Math.round(100 * e.charged_kwh / t);
}
function N(e, t) {
	return e == null ? null : `${new Intl.NumberFormat(t, {
		minimumFractionDigits: 1,
		maximumFractionDigits: 1
	}).format(e / 1e3)} kW`;
}
function P(e, t) {
	return e == null ? null : `${new Intl.NumberFormat(t, { maximumFractionDigits: 1 }).format(e)} kWh`;
}
function Xe(e, t, n) {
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
function Ze(e, t, n) {
	if (!n) return null;
	let r = Date.parse(e), i = Date.parse(t), a = Date.parse(n);
	return [
		r,
		i,
		a
	].some(Number.isNaN) || a < r || a > i ? null : (a - r) / (i - r);
}
function F(e) {
	if (!e) return null;
	let t = new Date(e);
	return Number.isNaN(t.getTime()) ? null : `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
}
// src/kinds.ts
var Qe = {
	washer: C`<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="13" r="5"/><circle cx="8" cy="5.5" r="0.6"/>`,
	dishwasher: C`<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8h16"/><path d="M8 13h8M8 16h8"/>`,
	dryer: C`<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="13" r="5"/><path d="M9.5 13a2.5 2.5 0 0 1 5 0"/>`,
	charger: C`<rect x="4" y="3" width="11" height="18" rx="2"/><path d="M7 7h5"/><path d="M10.5 10 8 14h3l-2 4"/><path d="M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-2-2"/>`
};
function I(e, t = 40) {
	let n = e && e in Qe ? e : "washer", r = Math.round(t * .6);
	return S`<span
    style="flex:none;width:${t}px;height:${t}px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--z-k-${n});color:var(--z-k-${n}-fg)"
    ><svg width=${r} height=${r} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${Qe[n]}</svg></span
  >`;
}
// src/define.ts
function L(e) {
	return (t) => (customElements.get(e) || customElements.define(e, t), t);
}
// src/format.ts
function R(e, t, n = Date.now()) {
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
function z(e, t) {
	return new Intl.DateTimeFormat(t, {
		hour: "2-digit",
		minute: "2-digit"
	}).format(new Date(e));
}
function $e(e, t, n) {
	return new Intl.NumberFormat(t, {
		minimumFractionDigits: n,
		maximumFractionDigits: n
	}).format(e);
}
function B(e, t) {
	let n = new Intl.NumberFormat(t, {
		style: "currency",
		currency: "EUR",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	}).format(Math.abs(e));
	return e < 0 ? "−" + n : n;
}
// src/i18n.ts
var et = {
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
		}
	}
};
function tt(e) {
	return e?.toLowerCase().startsWith("nl") ? "nl" : "en";
}
function V(e, t, n = {}) {
	let r = (e) => {
		let n = e;
		for (let e of t.split(".")) {
			if (typeof n != "object" || !n) return;
			n = n[e];
		}
		return typeof n == "string" ? n : void 0;
	};
	return (r(et[e]) ?? r(et.en) ?? t).replace(/\{(\w+)\}/g, (e, t) => t in n ? String(n[t]) : e);
}
// src/theme.ts
var H = o`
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
    --z-good-bg: #163b33;
    --z-good-text: #9fe3cf;
    --z-bad-bg: #3d1a1a;
    --z-bad-text: #f5b4b4;
  }
`;
// \0@oxc-project+runtime@0.161.0/helpers/esm/decorate.js
function U(e, t, n, r) {
	var i = arguments.length, a = i < 3 ? t : r === null ? r = Object.getOwnPropertyDescriptor(t, n) : r, o;
	if (typeof Reflect == "object" && typeof Reflect.decorate == "function") a = Reflect.decorate(e, t, n, r);
	else for (var s = e.length - 1; s >= 0; s--) (o = e[s]) && (a = (i < 3 ? o(a) : i > 3 ? o(t, n, a) : o(t, n)) || a);
	return i > 3 && a && Object.defineProperty(t, n, a), a;
}
// src/log.ts
var W = class extends k {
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
		let n = this.language, r = `log.${e.event}`, i = V(n, r, {
			name: t,
			energy: P(e.energy_kwh, this.locale) ?? ""
		});
		if (i === r && (i = `${t}: ${e.event}`), e.event === "started" && e.by) {
			let t = V(n, `log.by.${e.by}`);
			t !== `log.by.${e.by}` && (i += `, ${t}`);
		}
		return i;
	}
	render() {
		let e = this.data?.log ?? [];
		if (!e.length) return S``;
		let t = this.language, n = this.data?.today, r = [];
		return n?.cost_eur != null && r.push(V(t, "log.today_cost", { amount: B(n.cost_eur, this.locale) })), n?.saved_eur != null && r.push(V(t, "log.today_saved", { amount: B(n.saved_eur, this.locale) })), S`<section class="card">
      <div class="head">
        <h2>${V(t, "log.title")}</h2>
        ${r.length ? S`<span class="muted small">${r.join(" · ")}</span>` : T}
      </div>
      ${e.map((e) => {
			let t = this.who(e.id);
			return S`<div class="row">
          <span class="time muted">${z(Date.parse(e.at), this.locale)}</span>
          ${I(t.kind, 24)}
          <span class="what ${e.event === "failed" ? "bad" : ""}">${this.text(e, t.name)}</span>
          <span class="cost muted">${e.cost_eur == null ? "—" : B(e.cost_eur, this.locale)}</span>
        </div>`;
		})}
    </section>`;
	}
	static {
		this.styles = [H, o`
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
U([A({ attribute: !1 })], W.prototype, "hass", void 0), U([A({ attribute: !1 })], W.prototype, "language", void 0), U([A({ attribute: !1 })], W.prototype, "data", void 0), U([A({
	type: Boolean,
	reflect: !0
})], W.prototype, "dark", void 0), W = U([L("zephyr-control-log")], W);
// src/overview-rules.ts
var nt = 9e5;
function G(e, t) {
	let n = Date.parse(e), r = Date.parse(t);
	return Number.isNaN(n) || Number.isNaN(r) || r <= n ? null : (e) => {
		if (!e) return null;
		let t = Date.parse(e);
		return Number.isNaN(t) ? null : Math.min(1, Math.max(0, (t - n) / (r - n)));
	};
}
function rt(e, t, n, r) {
	let i = e(t), a = e(n);
	return i === null || a === null || a <= i ? null : {
		from: i,
		to: a,
		kind: r
	};
}
function it(e, t) {
	let n = G(e.now, e.horizon_end);
	if (!n) return [];
	if (t.state === "running" || t.state === "starting") {
		let r = rt(n, t.started_at ?? e.now, t.planned_finish, "running");
		return r ? [r] : [];
	}
	if (![
		"planned",
		"waiting",
		"shadow"
	].includes(t.state)) return [];
	let r = rt(n, t.planned_start, t.planned_finish, "planned");
	if (r) return [r];
	let i = rt(n, t.window_start, t.window_end, "window");
	return i ? [i] : [];
}
function at(e, t) {
	let n = G(e.now, e.horizon_end);
	if (!n) return [];
	let r = [];
	for (let e of t.blocks) {
		let i = rt(n, e.start, e.end, t.mode === "solar" ? "solar" : "planned");
		i && r.push(i.from === 0 && t.state === "charging" ? {
			...i,
			kind: t.mode === "solar" ? "solar" : "running"
		} : i);
	}
	return r;
}
function ot(e, t) {
	if (!t) return null;
	let n = G(e.now, e.horizon_end);
	if (!n) return null;
	let r = t, i = /^(\d{1,2}):(\d{2})$/.exec(t);
	if (i) {
		let t = new Date(Date.parse(e.now));
		t.setHours(Number(i[1]), Number(i[2]), 0, 0), t.getTime() < Date.parse(e.now) && t.setDate(t.getDate() + 1), r = t.toISOString();
	}
	let a = n(r);
	return a === null || a <= 0 || a >= 1 ? null : a;
}
function st(e, t) {
	if (e.state !== "running") return null;
	let n = e.started_at ? Date.parse(e.started_at) : NaN, r = e.planned_finish ? Date.parse(e.planned_finish) : NaN;
	return Number.isNaN(n) || Number.isNaN(r) || r <= n ? null : Math.round(Math.min(100, Math.max(0, 100 * (t - n) / (r - n))));
}
function ct(e, t) {
	if (!e) return null;
	let n = Date.parse(e);
	return Number.isNaN(n) || n <= t ? null : Math.ceil((n - t) / 6e4);
}
function lt(e) {
	if (e.cost_eur === null || e.cost_now_eur === null) return null;
	let t = e.cost_now_eur - e.cost_eur;
	return t > .005 ? t : null;
}
function ut(e) {
	return (e.state === "idle" || e.state === "done") && !e.reason;
}
function dt(e) {
	return e.appliances.filter((e) => e.mode === "control" && [
		"idle",
		"done",
		"failed"
	].includes(e.state));
}
function ft(e) {
	return {
		now: e.appliances.find((e) => e.state === "running" || e.state === "starting") ?? null,
		next: e.appliances.filter((e) => ["planned", "waiting"].includes(e.state) && (e.planned_start || e.window_start)).sort((e, t) => Date.parse(e.planned_start ?? e.window_start) - Date.parse(t.planned_start ?? t.window_start))[0] ?? null
	};
}
var pt = ["#65A982", "#238B57"], mt = ["#D77979", "#C74747"], ht = "#858B89", gt = .1;
function _t(e, t) {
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
function vt(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let r of e) {
		if (r.price === null || r.price === void 0) continue;
		let e = _t(r.start, t), i = n.get(e);
		i ? i.push(r.price) : n.set(e, [r.price]);
	}
	let r = new Map([...n].map(([e, t]) => [e, {
		mean: t.reduce((e, t) => e + t, 0) / t.length,
		lo: Math.min(...t),
		hi: Math.max(...t)
	}]));
	return e.map((e) => {
		if (e.price === null || e.price === void 0) return null;
		let n = r.get(_t(e.start, t));
		if (!n || n.mean <= 0) return ht;
		let i = Math.abs(n.mean) * gt, a = n.mean - i, o = n.mean + i;
		return e.price <= a ? pt[(n.lo < a ? (a - e.price) / (a - n.lo) : 1) < .5 ? 0 : 1] : e.price >= o ? mt[(n.hi > o ? (e.price - o) / (n.hi - o) : 1) < .5 ? 0 : 1] : ht;
	});
}
function yt(e, t) {
	let n = (e.timeline ?? []).filter((e) => !Number.isNaN(Date.parse(e.start))), r = G(e.now, e.horizon_end);
	if (!r || !n.some((e) => e.price !== null && e.price !== void 0)) return null;
	let i = n.map((e) => e.price).filter((e) => e != null), a = Math.min(0, ...i), o = Math.max(.01, ...i) - a, s = vt(n, t), c = [];
	return n.forEach((e, t) => {
		let n = Date.parse(e.start), i = r(e.start), a = r(new Date(n + nt).toISOString());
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
function bt(e) {
	if (!G(e.now, e.horizon_end)) return [];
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
		let n = i(t.id, t.name, t.kind ?? "washer", it(e, t));
		n && a.push(n);
	}
	for (let t of e.chargers ?? []) {
		let n = i(t.id, t.name, "charger", at(e, t));
		n && a.push(n);
	}
	return a.sort((e, t) => e.spans[0].from - t.spans[0].from);
}
// src/timeline.ts
var xt = "plan-appliance", K = class extends k {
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
			spans: it(e, t),
			goal: ["planned", "waiting"].includes(t.state) ? ot(e, t.done_by) : null,
			charger: !1
		}));
		for (let n of e.chargers ?? []) t.push({
			id: n.id,
			name: n.name,
			kind: "charger",
			spans: at(e, n),
			goal: n.state === "idle" ? null : ot(e, n.ready_by),
			charger: !0
		});
		return t;
	}
	render() {
		let e = this.data;
		if (!e) return S``;
		let t = this.rows(e);
		if (!t.length) return S``;
		let n = yt(e, this.hass?.config?.time_zone);
		return n ? this.chart(e, n, t) : this.plain(e, t);
	}
	chart(e, t, n) {
		let r = this.language, i = this.locale, a = bt(e), o = t.bars.filter((e) => e.price !== null), s = o[0]?.price ?? null, c = Math.min(...o.map((e) => e.price)), l = Math.max(...o.map((e) => e.price)), u = [...new Set(n.map((e) => e.goal).filter((e) => e !== null).map((e) => e.toFixed(4)))].map(Number), d = 1e3, f = 100 * (1 - t.zero);
		return S`<section class="card">
      <div class="title">
        <h2>${V(r, "overview.next24")}</h2>
        ${s === null ? T : S`<span class="muted small"
              >${V(r, "label.now")} <b class="now-price">${B(s, i)}</b> ·
              ${V(r, "overview.price_range", {
			lo: B(c, i),
			hi: B(l, i)
		})}</span
            >`}
      </div>
      ${a.length ? S`<div class="lanes">
            ${a.map((e) => S`<div class="lane">
                <span class="lane-label ${e.alignEnd ? "end" : ""}" style=${e.alignEnd ? `right:${(1 - e.spans[e.spans.length - 1].to) * 100}%` : `left:${e.spans[0].from * 100}%`}
                  >${I(e.kind, 20)}<b>${e.name}</b
                  ><span class="lane-times muted"
                    >${e.times.map((e) => `${z(Date.parse(e.start), i)} – ${z(Date.parse(e.end), i)}`).join(", ")}</span
                  ></span
                >
                ${e.spans.map((t) => S`<span class="lane-line" style="left:${t.from * 100}%;width:${(t.to - t.from) * 100}%;background:var(--z-k-${e.kind}-fg)"></span>`)}
              </div>`)}
          </div>` : T}
      <svg class="chart" viewBox="0 0 ${d} ${100}" preserveAspectRatio="none" role="img" aria-label=${V(r, "overview.chart_label")}>
        ${a.flatMap((e) => e.spans.map((t) => C`<rect class="col" x=${t.from * d} y="0" width=${(t.to - t.from) * d} height=${100} style="fill:var(--z-k-${e.kind}-fg)" />`))}
        ${t.bars.map((e) => {
			let t = Math.abs(e.value) * 100, n = e.value >= 0 ? f - t : f;
			return C`<rect x=${e.from * d + .6} y=${n} width=${Math.max(.8, e.width * d - 1.2)} height=${t} style="fill:${e.colour ?? "transparent"}"><title>${z(Date.parse(e.start), i)} · ${e.price === null ? "—" : B(e.price, i)}</title></rect>`;
		})}
        ${t.zero > .001 ? C`<rect x="0" y=${f - .3} width=${d} height="0.6" class="zero" />` : T}
        <rect x="0" y="0" width="3" height=${100} class="nowline" />
        ${u.map((e) => C`<rect x=${e * d - 1} y="0" width="3" height=${100} class="goalline" />`)}
      </svg>
      <div class="line">
        <div class="ticks">${this.ticks(e)}</div>
      </div>
      <div class="legend muted">
        <span><i class="sw" style="background:${pt[1]}"></i>${V(r, "overview.legend.cheap")}</span>
        <span><i class="sw" style="background:${ht}"></i>${V(r, "overview.legend.normal")}</span>
        <span><i class="sw" style="background:${mt[1]}"></i>${V(r, "overview.legend.dear")}</span>
        ${u.length ? S`<span><i class="goal-sw"></i>${V(r, "overview.legend.ready_by")}</span>` : T}
      </div>
    </section>`;
	}
	plain(e, t) {
		let n = this.language, r = t.every((e) => !e.spans.length), i = new Set(t.flatMap((e) => e.spans.map((e) => e.kind))), a = t.some((e) => e.goal !== null);
		return S`<section class="card">
      <div class="title"><h2>${V(n, "overview.next24")}</h2></div>
      ${t.map((e) => this.row(e, r))}
      <div class="line">
        <span class="label"></span>
        <div class="ticks">${this.ticks(e)}</div>
      </div>
      <div class="legend muted">
        ${i.has("running") ? S`<span><i class="sw running"></i>${V(n, "overview.legend.running")}</span>` : T}
        ${i.has("planned") ? S`<span><i class="sw planned"></i>${V(n, "overview.legend.planned")}</span>` : T}
        ${i.has("window") ? S`<span><i class="sw window"></i>${V(n, "overview.legend.window")}</span>` : T}
        ${i.has("solar") ? S`<span><i class="sw solar"></i>${V(n, "overview.legend.solar")}</span>` : T}
        ${a ? S`<span><i class="goal-sw"></i>${V(n, "overview.legend.ready_by")}</span>` : T}
      </div>
    </section>`;
	}
	row(e, t) {
		let n = this.language;
		return S`<div class="line">
      <span class="label">${I(e.kind, 24)}<span class="name">${e.name}</span></span>
      <div class="track">
        ${e.spans.map((e) => S`<div class="span ${e.kind}" style="left:${e.from * 100}%;width:${Math.max(.8, (e.to - e.from) * 100)}%"></div>`)}
        ${e.goal === null ? T : S`<div class="goal" style="left:${e.goal * 100}%"></div>`}
        ${t && !e.charger ? S`<span class="none muted">${V(n, "overview.nothing_planned")}</span>
              ${S`<button
                    class="plan"
                    @click=${() => this.dispatchEvent(new CustomEvent(xt, {
			detail: { id: e.id },
			bubbles: !0,
			composed: !0
		}))}
                  >
                    ${V(n, "button.plan")}
                  </button>`}` : T}
      </div>
    </div>`;
	}
	ticks(e) {
		let t = Date.parse(e.now), n = Date.parse(e.horizon_end), r = [S`<span style="left:0">${V(this.language, "label.now")}</span>`];
		if (Number.isNaN(t) || Number.isNaN(n) || n <= t) return r;
		let i = new Date(t);
		i.setMinutes(0, 0, 0), i.setHours(Math.ceil((i.getHours() + 1) / 6) * 6);
		for (let e = i.getTime(); e < n; e += 216e5) {
			let i = (e - t) / (n - t);
			i > .08 && i < .92 && r.push(S`<span class="mid" style="left:${i * 100}%">${z(e, this.locale)}</span>`);
		}
		return r;
	}
	static {
		this.styles = [H, o`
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
U([A({ attribute: !1 })], K.prototype, "hass", void 0), U([A({ attribute: !1 })], K.prototype, "language", void 0), U([A({ attribute: !1 })], K.prototype, "data", void 0), U([A({
	type: Boolean,
	reflect: !0
})], K.prototype, "dark", void 0), K = U([L("zephyr-control-timeline")], K);
// src/dialog.ts
var q = class extends k {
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
				this.preview = Ue(t) === "preview_unsupported" ? { kind: "none" } : {
					kind: "error",
					text: M(t)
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
			this.error = V(this.language, "failed", { error: M(e) });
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
		return t ? S`
      <div class="scrim" @click=${this.close}></div>
      <div class="box" role="dialog" aria-modal="true" aria-labelledby="title">
        <h2 id="title">${V(e, "dialog.title", { name: t.name })}</h2>
        <div class="two">
          <label
            >${V(e, "dialog.earliest")}
            <input
              type="time"
              .value=${this.earliest}
              @change=${(e) => {
			this.earliest = e.target.value, this.ask();
		}}
            />${this.earliest ? T : S`<span class="hint">${V(e, "dialog.earliest_hint")}</span>`}</label
          >
          <label
            >${V(e, "dialog.done_by")}
            <input
              type="time"
              .value=${this.doneBy}
              @change=${(e) => {
			this.doneBy = e.target.value, this.ask();
		}}
            />${this.doneBy ? T : S`<span class="hint">${V(e, "dialog.done_by_hint")}</span>`}</label
          >
        </div>
        <label
          >${V(e, "dialog.runs")}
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
		].map((n) => S`<option value=${n} ?selected=${n === this.runs}>
                  ${V(e, "dialog.run_n", { n })}${n === 1 ? this.learned(t) : ""}
                </option>`)}
          </select>
        </label>
        ${this.proposal()}
        ${this.error ? S`<div class="note bad">${this.error}</div>` : T}
        <div class="actions">
          <button class="quiet" @click=${this.close}>
            ${V(e, "dialog.cancel")}
          </button>
          <button class="main" ?disabled=${this.busy} @click=${this.plan}>
            ${this.planLabel()}
          </button>
        </div>
      </div>
    ` : S``;
	}
	learned(e) {
		let t = e.profile;
		if (!t) return "";
		let n = [];
		return t.duration_min !== null && n.push(V(this.language, "dialog.minutes", { n: t.duration_min })), t.energy_kwh !== null && n.push(V(this.language, "dialog.kwh", { n: $e(t.energy_kwh, this.locale, 1) })), n.length ? ` (${V(this.language, "dialog.learned", { what: n.join(", ") })})` : "";
	}
	planLabel() {
		let e = this.preview, t = e.kind === "ok" ? R(e.preview.start, this.locale) : null;
		return t ? V(this.language, "dialog.plan_at", { time: t }) : V(this.language, "dialog.plan");
	}
	proposal() {
		let e = this.language, t = this.preview;
		if (t.kind === "none") return T;
		if (t.kind === "asking") return S`<div class="proposal muted">${V(e, "dialog.asking")}</div>`;
		if (t.kind === "error") return S`<div class="note bad">${V(e, "failed", { error: t.text })}</div>`;
		let n = t.preview, r = R(n.start, this.locale), i = R(n.finish, this.locale), a = n.cost_eur !== null && n.cost_now_eur !== null && n.cost_now_eur > n.cost_eur ? n.cost_now_eur - n.cost_eur : null, o = [];
		return n.solar_share !== null && n.solar_share >= .05 && o.push(V(e, "dialog.solar", { pct: Math.round(n.solar_share * 100) })), a !== null && o.push(V(e, "dialog.cheaper", { amount: B(a, this.locale) })), S`<div class="proposal">
      <span class="muted small">${V(e, "dialog.proposal")}</span>
      <div class="stats">
        ${r ? St(V(e, "label.start"), r) : T}
        ${i ? St(V(e, "label.finish"), i) : T}
        ${n.cost_eur === null ? T : St(V(e, "label.cost"), B(n.cost_eur, this.locale))}
      </div>
      ${!n.reachable && this.doneBy ? S`<span class="warn-text"
            >${V(e, "dialog.unreachable", { time: this.doneBy })}</span
          >` : o.length ? S`<span class="good-text">${o.join("; ")}.</span>` : T}
    </div>`;
	}
	static {
		this.styles = [H, o`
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
U([A({ attribute: !1 })], q.prototype, "hass", void 0), U([A({ attribute: !1 })], q.prototype, "appliance", void 0), U([A({ attribute: !1 })], q.prototype, "language", void 0), U([A({
	type: Boolean,
	reflect: !0
})], q.prototype, "dark", void 0), U([j()], q.prototype, "earliest", void 0), U([j()], q.prototype, "doneBy", void 0), U([j()], q.prototype, "runs", void 0), U([j()], q.prototype, "preview", void 0), U([j()], q.prototype, "busy", void 0), U([j()], q.prototype, "error", void 0), q = U([L("zephyr-control-plan-dialog")], q);
function St(e, t) {
	return S`<div class="stat">
    <span class="muted small">${e}</span><span class="value">${t}</span>
  </div>`;
}
var Ct = "appliance", wt = /* @__PURE__ */ new Set([
	"running_w",
	"confirm_within",
	"start_grace",
	"power_entity"
]);
function Tt(e) {
	let t = e.selector ?? {};
	return "text" in t ? "text" : "time" in t ? "time" : "number" in t ? "number" : "select" in t ? "choice" : "device" in t ? "device" : "entity" in t ? "entity" : "unknown";
}
function Et(e) {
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
function Dt(e) {
	let t = e.selector?.number?.unit_of_measurement;
	return typeof t == "string" ? t : null;
}
function Ot(e) {
	return e.description?.suggested_value ?? e.default ?? "";
}
function kt(e) {
	return wt.has(e.name) ? !e.required || Ot(e) !== "" : !1;
}
function At(e) {
	return e === "entities" ? 3 : e === "user" ? 1 : 2;
}
function jt(e, t) {
	let n = {};
	for (let r of e) {
		let e = t[r.name];
		if (e != null && e !== "") {
			if (Tt(r) === "number") {
				let t = Number(e);
				Number.isNaN(t) || (n[r.name] = t);
			} else Tt(r) === "time" ? n[r.name] = /^\d{1,2}:\d{2}$/.test(String(e)) ? `${e}:00` : e : n[r.name] = e;
		}
	}
	return n;
}
function Mt(e) {
	let t = /^(\d{1,2}):(\d{2})/.exec(String(e ?? ""));
	return t ? `${t[1].padStart(2, "0")}:${t[2]}` : "";
}
function Nt(e, t, n) {
	return Object.values(e.devices ?? {}).filter((e) => !t || (e.config_entries ?? []).some((e) => n[e] === t)).map((e) => ({
		id: e.id,
		name: e.name_by_user || e.name || e.id
	})).sort((e, t) => e.name.localeCompare(t.name));
}
function Pt(e, t) {
	let n = t ?? {}, r = Array.isArray(n.include_entities) ? n.include_entities : null, i = [].concat(n.domain ?? []).map(String).filter(Boolean), a = [].concat(n.device_class ?? []).map(String).filter(Boolean);
	return (r ?? Object.keys(e.states)).filter((t) => {
		let n = e.states[t];
		return !(!r && !n || i.length && !i.includes(t.split(".")[0]) || a.length && !a.includes(String(n?.attributes.device_class ?? "")));
	}).map((t) => ({
		id: t,
		name: String(e.states[t]?.attributes.friendly_name ?? t)
	})).sort((e, t) => e.name.localeCompare(t.name));
}
var Ft = "config/config_entries/subentries/flow";
function It(e, t) {
	return e.callApi("POST", Ft, {
		handler: [t, Ct],
		show_advanced_options: !1
	});
}
function Lt(e, t, n) {
	return e.callApi("POST", Ft, {
		handler: [t, Ct],
		show_advanced_options: !1,
		source: "reconfigure",
		subentry_id: n
	});
}
function Rt(e, t, n) {
	return e.callApi("POST", `${Ft}/${t}`, n);
}
function zt(e, t) {
	return e.callApi("DELETE", `${Ft}/${t}`);
}
function Bt(e, t, n) {
	return e.callWS({
		type: "config_entries/subentries/delete",
		entry_id: t,
		subentry_id: n
	});
}
async function Vt(e) {
	let t = await e.callWS({ type: "config_entries/get" }), n = {};
	for (let e of t) n[e.entry_id] = e.domain;
	return {
		controlEntryId: t.find((e) => e.domain === "zephyr_control")?.entry_id ?? null,
		domains: n
	};
}
// src/flow-dialog.ts
var Ht = /* @__PURE__ */ new Set(["home_connect", "miele"]), J = class extends k {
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
				this.show(this.subentryId ? await Lt(this.hass, this.entryId, this.subentryId) : await It(this.hass, this.entryId));
			} catch (e) {
				this.error = V(this.language, "failed", { error: M(e) });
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
		for (let t of e.data_schema ?? []) n[t.name] = Ot(t);
		this.values = n, this.open = Object.keys(e.errors ?? {}).some((t) => (e.data_schema ?? []).some((e) => e.name === t && kt(e))), this.updateComplete.then(() => this.renderRoot.querySelector("input, select, button.chip")?.focus());
	}
	async next() {
		if (!this.hass || !this.step) return;
		let e = this.step.data_schema ?? [];
		this.step.step_id === "user" && (this.name = String(this.values.name ?? ""), this.adapter = String(this.values.adapter ?? "")), this.busy = !0, this.error = "";
		try {
			this.show(await Rt(this.hass, this.step.flow_id, jt(e, this.values)));
		} catch (e) {
			this.error = V(this.language, "failed", { error: M(e) });
		} finally {
			this.busy = !1;
		}
	}
	async cancel() {
		if (this.step && !this.done && this.hass) try {
			await zt(this.hass, this.step.flow_id);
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
		return Ht.has(this.adapter) ? 3 : 2;
	}
	label(e) {
		let t = `flow.field.${e}`, n = V(this.language, t, { adapter: V(this.language, `flow.option.adapter.${this.adapter}`) });
		return n === t ? e : n;
	}
	hint(e) {
		let t = `flow.hint.${e}`, n = V(this.language, t);
		return n === t ? null : n;
	}
	optionLabel(e, t) {
		let n = `flow.option.${e}.${t.value}`, r = V(this.language, n);
		return r === n ? t.label ?? t.value : r;
	}
	errorFor(e) {
		if (!e) return null;
		let t = `flow.error.${e}`, n = V(this.language, t);
		return n === t ? e : n;
	}
	render() {
		let e = this.language, t = this.step, n = t?.step_id, r = n === "reconfigure", i = At(n), a = r || n === "entities" || n === "details" && !Ht.has(this.adapter), o = t?.data_schema ?? [], s = o.filter((e) => !kt(e)), c = o.filter((e) => kt(e)), l = t?.errors ?? {};
		return S`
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
          ${t && !r ? S`<span class="muted small"
                >${V(e, "flow.step", {
			n: i,
			total: this.total
		})}</span
              >` : T}
          <h2 id="title">
            ${V(e, `flow.title.${n ?? "user"}`, { name: this.name })}
          </h2>
        </div>
        ${n === "entities" ? S`<div class="note">${V(e, "flow.entities_note")}</div>` : T}
        ${s.map((e) => this.field(e, l[e.name]))}
        ${c.length ? S`<details ?open=${this.open} @toggle=${(e) => this.open = e.target.open}>
              <summary>${V(e, "flow.advanced")}</summary>
              <div class="advanced">
                ${c.map((e) => this.field(e, l[e.name]))}
              </div>
            </details>` : T}
        ${l.base ? S`<div class="note bad">${this.errorFor(l.base)}</div>` : T}
        ${this.error ? S`<div class="note bad">${this.error}</div>` : T}
        <div class="actions">
          <button type="button" class="quiet" @click=${() => this.cancel()}>
            ${V(e, "flow.cancel")}
          </button>
          <button type="submit" class="main" ?disabled=${this.busy || !t}>
            ${V(e, r ? "flow.save" : a ? "flow.add" : "flow.next")}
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
		let n = this.values[e.name], r = this.hint(e.name), i = this.errorFor(t), a = this.label(e.name), o = S`${r ? S`<span class="hint">${r}</span>` : T}${i ? S`<span class="field-error">${i}</span>` : T}`, s = Tt(e);
		if (s === "choice") {
			let t = Et(e);
			return t.length <= 4 ? S`<div class="field" role="group" aria-label=${a}>
          <span>${a}</span>
          <div class="chips">
            ${t.map((t) => S`<button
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
			return this.select(e, a, Nt(this.hass, typeof t == "string" ? t : void 0, this.entryDomains), o);
		}
		if (s === "entity") return this.select(e, a, Pt(this.hass, e.selector?.entity), o);
		let c = s === "number" ? Dt(e) : null;
		return S`<label class="field">
      <span>${a}</span>
      <span class="input-wrap">
        <input
          type=${s === "time" ? "time" : s === "number" ? "number" : "text"}
          .value=${s === "time" ? Mt(n) : String(n ?? "")}
          ?required=${!!e.required && s !== "time"}
          @input=${(t) => this.set(e.name, t.target.value)}
        />${c ? S`<span class="unit">${c}</span>` : T}
      </span>
      ${o}
    </label>`;
	}
	select(e, t, n, r) {
		let i = String(this.values[e.name] ?? "");
		return S`<label class="field">
      <span>${t}</span>
      <select
        @change=${(t) => this.set(e.name, t.target.value)}
      >
        <option value="" ?selected=${i === ""}>
          ${e.required ? V(this.language, "flow.choose") : V(this.language, "flow.none")}
        </option>
        ${n.map((e) => S`<option value=${e.id} ?selected=${e.id === i}>${e.name}</option>`)}
      </select>
      ${r}
    </label>`;
	}
	static {
		this.styles = [H, o`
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
U([A({ attribute: !1 })], J.prototype, "hass", void 0), U([A({ attribute: !1 })], J.prototype, "language", void 0), U([A({ attribute: !1 })], J.prototype, "entryId", void 0), U([A({ attribute: !1 })], J.prototype, "subentryId", void 0), U([A({ attribute: !1 })], J.prototype, "applianceName", void 0), U([A({ attribute: !1 })], J.prototype, "entryDomains", void 0), U([A({
	type: Boolean,
	reflect: !0
})], J.prototype, "dark", void 0), U([j()], J.prototype, "step", void 0), U([j()], J.prototype, "values", void 0), U([j()], J.prototype, "busy", void 0), U([j()], J.prototype, "error", void 0), U([j()], J.prototype, "open", void 0), J = U([L("zephyr-control-flow-dialog")], J);
// src/settings.ts
var Ut = S`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>`, Wt = "control-changed", Y = class extends k {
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
			let e = await Vt(this.hass);
			this.entryId = e.controlEntryId, this.domains = e.domains, this.adding && this.openAdd();
		} catch (e) {
			this.error = V(this.language, "failed", { error: M(e) });
		}
	}
	openAdd() {
		this.entryId && (this.dialog = {
			subentryId: "",
			name: ""
		});
	}
	changed() {
		this.dispatchEvent(new CustomEvent(Wt, {
			bubbles: !0,
			composed: !0
		}));
	}
	async removeOne(e) {
		if (this.hass && this.entryId) {
			this.error = "";
			try {
				await Bt(this.hass, this.entryId, e.id), this.changed();
			} catch (e) {
				this.error = V(this.language, "failed", { error: M(e) });
			} finally {
				this.asking = null;
			}
		}
	}
	render() {
		let e = this.language, t = !!this.hass?.user?.is_admin, n = this.data?.appliances ?? [], r = this.data?.link;
		return S`
      <section class="card">
        <div class="head">
          <h2>${V(e, "settings.appliances")}</h2>
          ${t ? S`<button class="main" ?disabled=${!this.entryId} @click=${this.openAdd}>
                ${Ut}${V(e, "settings.add")}
              </button>` : T}
        </div>
        ${t ? T : S`<div class="muted">${V(e, "settings.admin_only")}</div>`}
        ${n.map((n) => this.row(e, n, t))}
        ${this.error ? S`<div class="note bad">${this.error}</div>` : T}
      </section>
      <section class="card">
        <h2>${V(e, "settings.link")}</h2>
        <div class="facts">
          <div class="fact">
            <span class="muted small">${V(e, "settings.link_state")}</span>
            <span
              >${r?.state === "ok" ? V(e, "settings.link_ok") : r ? V(e, `link.${r.state}`) : "—"}</span
            >
          </div>
          <div class="fact">
            <span class="muted small">${V(e, "settings.zephyr")}</span>
            <span>${r?.zephyr_version ?? "—"}</span>
          </div>
          <div class="fact">
            <span class="muted small">${V(e, "settings.control")}</span>
            <span>${this.controlVersion ?? "—"}</span>
          </div>
        </div>
      </section>
      ${this.dialog && this.entryId ? S`<zephyr-control-flow-dialog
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
          ></zephyr-control-flow-dialog>` : T}
    `;
	}
	row(e, t, n) {
		let r = [V(e, `kind.${t.kind}`)];
		t.done_by && r.push(V(e, "settings.ready_by", { time: t.done_by }));
		let i = this.asking === t.id;
		return S`<div class="row">
      <div class="what">
        <span class="name"
          >${t.name}
          ${t.mode === "shadow" ? S`<span class="chip warn">${V(e, "settings.shadow")}</span>` : T}</span
        >
        <span class="muted small">${r.join(" · ")}</span>
      </div>
      ${n && !i ? S`<button @click=${() => this.dialog = {
			subentryId: t.id,
			name: t.name
		}}>
              ${V(e, "settings.change")}
            </button>
            <button class="quiet" @click=${() => this.asking = t.id}>
              ${V(e, "settings.remove")}
            </button>` : T}
      ${i ? S`<div class="ask">
            <span>${V(e, "settings.remove_ask", { name: t.name })}</span>
            <button @click=${() => this.asking = null}>${V(e, "settings.remove_no")}</button>
            <button class="danger" @click=${() => this.removeOne(t)}>
              ${V(e, "settings.remove_yes")}
            </button>
          </div>` : T}
    </div>`;
	}
	static {
		this.styles = [H, o`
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
U([A({ attribute: !1 })], Y.prototype, "hass", void 0), U([A({ attribute: !1 })], Y.prototype, "language", void 0), U([A({ attribute: !1 })], Y.prototype, "data", void 0), U([A({ attribute: !1 })], Y.prototype, "controlVersion", void 0), U([A({
	type: Boolean,
	reflect: !0
})], Y.prototype, "dark", void 0), U([A({ type: Boolean })], Y.prototype, "adding", void 0), U([j()], Y.prototype, "entryId", void 0), U([j()], Y.prototype, "domains", void 0), U([j()], Y.prototype, "dialog", void 0), U([j()], Y.prototype, "asking", void 0), U([j()], Y.prototype, "error", void 0), Y = U([L("zephyr-control-settings")], Y);
// src/charger-control.ts
var Gt = "zephyr_control";
function Kt(e, t) {
	for (let n of Object.values(e.entities ?? {})) if (n.platform === Gt && n.translation_key === t) return n.entity_id;
	return null;
}
async function qt(e, t, n) {
	try {
		await e.callWS(t);
	} catch (e) {
		if (Ue(e) !== "unknown_command") throw e;
		await n();
	}
}
function Jt(e, t, n) {
	return qt(e, {
		type: `${Gt}/charger_mode`,
		charger_id: t,
		mode: n
	}, async () => {
		let t = Kt(e, "charge_mode");
		if (!t) throw Error("charge_mode");
		await e.callService("select", "select_option", {
			entity_id: t,
			option: n
		});
	});
}
function Yt(e, t, n, r, i) {
	let a = {
		type: `${Gt}/charger_goal`,
		charger_id: t
	};
	return n && (a.ready_by = n), r !== null && (a.goal = r), qt(e, a, async () => {
		if (n) {
			let t = Kt(e, "ready_by");
			if (!t) throw Error("ready_by");
			await e.callService("time", "set_value", {
				entity_id: t,
				time: `${n}:00`
			});
		}
		if (r !== null) {
			let t = Kt(e, i === "%" ? "goal_soc" : "goal_kwh");
			if (!t) throw Error("goal");
			await e.callService("number", "set_value", {
				entity_id: t,
				value: r
			});
		}
	});
}
// src/charger-dialog.ts
var X = class extends k {
	constructor(...e) {
		super(...e), this.language = "en", this.charger = null, this.dark = !1, this.readyBy = "", this.goal = "", this.busy = !1, this.error = "", this.onKey = (e) => {
			e.key === "Escape" && this.close();
		};
	}
	connectedCallback() {
		super.connectedCallback(), this.readyBy = F(this.charger?.ready_by ?? null) ?? this.charger?.default_ready_by ?? "", this.goal = this.charger?.goal == null ? "" : String(this.charger.goal), this.addEventListener("keydown", this.onKey);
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
		let t = F(e.ready_by), n = this.goal === "" ? null : Number(this.goal);
		this.busy = !0, this.error = "";
		try {
			await Yt(this.hass, e.id, this.readyBy && this.readyBy !== t ? this.readyBy : null, n !== null && !Number.isNaN(n) && n !== e.goal ? n : null, e.goal_unit), this.close();
		} catch (e) {
			this.error = V(this.language, "failed", { error: M(e) });
		} finally {
			this.busy = !1;
		}
	}
	render() {
		let e = this.language, t = this.charger?.goal_unit === "%";
		return S`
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
        <h2 id="title">${V(e, "charger.dialog.title")}</h2>
        <div class="two">
          <label
            >${V(e, "charger.dialog.ready_by")}
            <input
              type="time"
              .value=${this.readyBy}
              @input=${(e) => this.readyBy = e.target.value}
          /></label>
          <label
            >${V(e, t ? "charger.dialog.goal_soc" : "charger.dialog.goal_kwh")}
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
        ${t ? T : S`<div class="quick">
              ${[
			10,
			20,
			40
		].map((e) => S`<button
                  type="button"
                  class="chip ${String(e) === this.goal ? "on" : ""}"
                  @click=${() => this.goal = String(e)}
                >
                  +${e} kWh
                </button>`)}
            </div>`}
        <div class="info">${V(e, "charger.dialog.replan")}</div>
        ${this.error ? S`<div class="note bad">${this.error}</div>` : T}
        <div class="actions">
          <button type="button" class="quiet" @click=${this.close}>
            ${V(e, "charger.dialog.cancel")}
          </button>
          <button type="submit" class="main" ?disabled=${this.busy}>
            ${V(e, "charger.dialog.save")}
          </button>
        </div>
      </form>
    `;
	}
	static {
		this.styles = [H, o`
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
U([A({ attribute: !1 })], X.prototype, "hass", void 0), U([A({ attribute: !1 })], X.prototype, "language", void 0), U([A({ attribute: !1 })], X.prototype, "charger", void 0), U([A({
	type: Boolean,
	reflect: !0
})], X.prototype, "dark", void 0), U([j()], X.prototype, "readyBy", void 0), U([j()], X.prototype, "goal", void 0), U([j()], X.prototype, "busy", void 0), U([j()], X.prototype, "error", void 0), X = U([L("zephyr-control-charger-dialog")], X);
// src/charger.ts
var Xt = S`<svg class="icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4" y="3" width="11" height="18" rx="2" /><path d="M7 7h5" /><path d="M10.5 10 8 14h3l-2 4" /><path d="M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-2-2" /></svg>`, Z = class extends k {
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
				await Jt(this.hass, this.charger.id, e);
			} catch (e) {
				this.chosen = null, this.error = V(this.language, "failed", { error: M(e) });
			} finally {
				this.busy = !1;
			}
		}
	}
	render() {
		let e = this.charger, t = this.data;
		if (!e || !t) return S``;
		let n = this.language, r = this.locale, i = e.state !== "idle", a = i ? e.connected_at ? V(n, "charger.connected_at", { time: R(e.connected_at, r) ?? "" }) : null : e.last_session?.energy_kwh == null ? null : V(n, "charger.last_session", {
			energy: P(e.last_session.energy_kwh, r) ?? "",
			time: R(e.last_session.finished_at ?? null, r) ?? ""
		}), o = e.state === "blocked" ? this.chosen : this.chosen ?? e.mode, s = N(e.power_w, r), c = Ye(e), l = Xe(t.now, t.horizon_end, e.blocks), u = Ze(t.now, t.horizon_end, e.ready_by), d = F(e.ready_by) ?? e.default_ready_by ?? null;
		return S`
      <section class="card">
        <div class="head">
          ${Xt}
          <div class="title">
            <h2>${e.name}</h2>
            ${a ? S`<span class="muted small">${a}</span>` : T}
          </div>
          <span class="chip ${Ge(e)}">${V(n, Ke(e))}</span>
        </div>
        ${Je(e).filter((e) => e.key === "charger.reason.other_captain").map((t) => this.note(t.key, t.tone, e, d))}
        ${i && s ? S`<div class="power">
              <span class="big">${s}</span>
              <span class="muted"
                >${e.mode === "solar" ? V(n, "charger.solar_surplus") : e.target_w && e.state !== "blocked" ? V(n, "charger.of_planned", { power: N(e.target_w, r) ?? "" }) : V(n, "charger.now")}</span
              >
            </div>` : T}
        ${i ? T : S`<span class="muted small">${V(n, "charger.on_connect")}</span>`}
        <div class="modes" role="group" aria-label=${V(n, "charger.modes")}>
          ${We.map((e) => S`<button
              class="mode ${e === o ? "on" : ""}"
              aria-pressed=${e === o ? "true" : "false"}
              ?disabled=${this.busy}
              @click=${() => this.mode(e)}
            >
              ${V(n, `charger.mode.${e}`)}
            </button>`)}
        </div>
        ${i && (e.mode === "plan" || e.mode === "solar") ? S`<div class="session">
              <span
                >${d ? S`<b>${V(n, "charger.ready_by", { time: d })}</b>` : T}${d && e.goal !== null ? " · " : ""}${e.goal === null ? T : S`<b>${e.goal_unit === "%" ? V(n, "charger.goal_soc", { n: e.goal }) : V(n, "charger.goal_kwh", { n: e.goal })}</b>`}</span
              >
              <button class="small-btn" @click=${() => this.adjusting = !0}>
                ${V(n, "charger.adjust")}
              </button>
            </div>` : T}
        ${i ? T : S`<span class="muted small"
              >${d ? V(n, "charger.connect_hint", { time: d }) : V(n, "charger.connect_hint_plain")}</span
            >`}
        ${Je(e).filter((e) => e.key !== "charger.reason.other_captain").map((t) => this.note(t.key, t.tone, e, d))}
        ${i && c !== null ? S`<div class="progress">
              <div class="progress-text">
                <span
                  >${V(n, "charger.charged_of", {
			charged: P(e.charged_kwh, r) ?? "",
			total: P((e.charged_kwh ?? 0) + (e.remaining_kwh ?? 0), r) ?? ""
		})}</span
                ><span class="muted">${c}%</span>
              </div>
              <div class="track"><div class="fill" style="width:${c}%"></div></div>
            </div>` : T}
        ${i ? this.stats(e) : T}
        ${l.length || i && u !== null ? S`<div class="bar-wrap" aria-hidden="true">
              <div class="bar">
                ${l.map((t) => S`<div
                      class="span ${e.mode === "solar" ? "solar" : ""}"
                      style="left:${t.from * 100}%;width:${Math.max(.8, (t.to - t.from) * 100)}%"
                    ></div>`)}
                <div class="mark now"></div>
                ${u === null ? T : S`<div class="mark goal" style="left:${u * 100}%"></div>`}
              </div>
              <div class="ticks">${this.ticks(t)}</div>
              <div class="legend muted">
                <span><i class="swatch ${e.mode === "solar" ? "solar" : ""}"></i>${V(n, e.mode === "solar" ? "charger.legend_solar" : "charger.legend_plan")}</span>
                ${u === null ? T : S`<span><i class="goal-line"></i>${V(n, "charger.legend_ready")}</span>`}
              </div>
            </div>` : T}
        ${this.error ? S`<div class="note bad">${this.error}</div>` : T}
      </section>
      ${this.adjusting ? S`<zephyr-control-charger-dialog
            .hass=${this.hass}
            .language=${n}
            .charger=${e}
            ?dark=${this.dark}
            @closed=${() => this.adjusting = !1}
          ></zephyr-control-charger-dialog>` : T}
    `;
	}
	note(e, t, n, r) {
		let i = n.goal === null ? "" : n.goal_unit === "%" ? `${n.goal}%` : P(n.goal, this.locale) ?? "";
		return S`<div class="note ${t}">
      ${V(this.language, e, {
			goal: i,
			time: r ?? ""
		})}
    </div>`;
	}
	stats(e) {
		let t = this.language, n = this.locale, r = [], i = (e, t) => {
			t && r.push(S`<div class="stat"><span class="muted small">${e}</span><span class="value">${t}</span></div>`);
		};
		return i(V(t, "charger.remaining"), P(e.remaining_kwh, n)), e.mode === "plan" && (i(V(t, "charger.planned"), P(e.planned_kwh, n)), i(V(t, "charger.cost"), e.cost_eur === null ? null : B(e.cost_eur, n)), e.reachable !== null && i(V(t, "charger.on_time"), V(t, e.reachable ? "charger.yes" : "charger.no"))), r.length ? S`<div class="stats">${r}</div>` : T;
	}
	ticks(e) {
		let t = Date.parse(e.now), n = Date.parse(e.horizon_end), r = [S`<span style="left:0">${V(this.language, "label.now")}</span>`], i = new Date(t);
		i.setMinutes(0, 0, 0), i.setHours(Math.ceil((i.getHours() + 1) / 6) * 6);
		for (let e = i.getTime(); e < n; e += 216e5) {
			let i = (e - t) / (n - t);
			i > .08 && i < .86 && r.push(S`<span class="mid" style="left:${i * 100}%">${z(e, this.locale)}</span>`);
		}
		return r.push(S`<span style="right:0">${z(n, this.locale)}</span>`), r;
	}
	static {
		this.styles = [H, o`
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
U([A({ attribute: !1 })], Z.prototype, "hass", void 0), U([A({ attribute: !1 })], Z.prototype, "language", void 0), U([A({ attribute: !1 })], Z.prototype, "data", void 0), U([A({ attribute: !1 })], Z.prototype, "charger", void 0), U([A({
	type: Boolean,
	reflect: !0
})], Z.prototype, "dark", void 0), U([j()], Z.prototype, "busy", void 0), U([j()], Z.prototype, "error", void 0), U([j()], Z.prototype, "adjusting", void 0), U([j()], Z.prototype, "chosen", void 0), Z = U([L("zephyr-control-charger")], Z);
// src/logo.ts
var Zt = "M7.49 20.82C7.49 20.80 8.19 19.78 8.72 19.03C9.95 17.30 11.04 15.73 11.20 15.46C11.22 15.42 11.16 15.41 10.83 15.43C9.35 15.51 8.52 15.56 8.36 15.56L8.18 15.56L8.30 15.41C8.41 15.27 8.92 14.62 10.90 12.10L11.51 11.31L12.59 10.73C14.08 9.94 15.54 9.18 15.58 9.18C15.62 9.18 14.06 11.25 12.81 12.85L12.24 13.59L13.96 13.60L15.69 13.62L14.68 14.58C11.88 17.25 7.47 21.07 7.49 20.82ZM20.20 20.70C19.98 20.62 19.80 20.48 19.70 20.32L19.61 20.16L17.30 20.16L14.99 20.16L14.90 20.05C14.77 19.91 14.78 19.76 14.91 19.63L15.01 19.53L17.31 19.53L19.62 19.53L19.69 19.40C19.99 18.81 20.88 18.78 21.20 19.35L21.31 19.53L22.09 19.53L22.86 19.53L22.95 19.62C23.07 19.74 23.07 19.94 22.94 20.07L22.85 20.16L22.08 20.16L21.31 20.16L21.24 20.28C21.05 20.64 20.57 20.83 20.20 20.70ZM17.01 18.71C16.81 18.65 16.63 18.51 16.51 18.31L16.40 18.14L15.65 18.14C14.91 18.14 14.91 18.14 14.82 18.05C14.66 17.89 14.67 17.66 14.85 17.53C14.94 17.46 15.01 17.46 15.69 17.45L16.43 17.43L16.52 17.28C16.78 16.88 17.32 16.75 17.76 16.98C17.91 17.06 18.10 17.25 18.14 17.37C18.16 17.44 18.18 17.44 20.51 17.45L22.87 17.46L22.97 17.57C23.11 17.73 23.11 17.90 22.97 18.03L22.87 18.14L20.53 18.14L18.20 18.14L18.15 18.24C18.00 18.61 17.44 18.85 17.01 18.71ZM20.17 16.59C19.90 16.49 19.62 16.23 19.62 16.09C19.62 16.05 19.09 16.04 17.35 16.04C15.86 16.04 15.06 16.03 15.01 16.01C14.79 15.89 14.80 15.49 15.03 15.39C15.10 15.36 15.70 15.35 17.35 15.35L19.57 15.35L19.69 15.16C19.88 14.87 20.08 14.77 20.45 14.77C20.82 14.77 21.03 14.87 21.22 15.16L21.33 15.33L22.10 15.35L22.87 15.36L22.95 15.46C23.07 15.61 23.07 15.81 22.93 15.94L22.83 16.04L22.08 16.04L21.34 16.04L21.24 16.20C21.02 16.55 20.55 16.72 20.17 16.59ZM5.90 13.92C5.38 13.87 4.80 13.71 4.34 13.48C4.07 13.34 3.72 13.14 3.72 13.11C3.72 13.10 3.87 13.12 4.06 13.14C4.60 13.22 5.80 13.18 6.44 13.07C7.36 12.91 8.45 12.58 9.32 12.21C9.54 12.11 9.74 12.04 9.75 12.05C9.79 12.10 8.86 12.96 8.55 13.17C7.69 13.76 6.84 14.00 5.90 13.92ZM18.42 13.02C17.04 12.82 16.00 11.89 15.90 10.77C15.80 9.59 16.92 8.55 18.05 8.78L18.16 8.80L17.93 9.04C17.54 9.44 17.39 9.91 17.50 10.33C17.82 11.48 19.41 11.67 20.46 10.68C21.05 10.12 21.34 9.44 21.34 8.57C21.34 6.10 18.67 4.51 15.79 5.26C14.97 5.47 14.36 5.78 11.91 7.23C10.57 8.02 9.70 8.47 8.79 8.84C6.40 9.82 4.06 9.89 2.43 9.05C2.08 8.87 1.66 8.59 1.63 8.52C1.62 8.49 1.63 8.48 1.66 8.49C1.76 8.56 2.53 8.76 2.99 8.84C5.22 9.24 7.42 8.83 9.49 7.64C10.26 7.20 10.97 6.70 12.05 5.83C14.38 3.96 15.79 3.34 17.68 3.34C20.68 3.35 22.82 5.41 22.92 8.39C23.00 10.89 21.23 12.97 18.97 13.03C18.72 13.03 18.47 13.03 18.42 13.02ZM4.64 12.24C3.78 12.15 2.85 11.89 2.10 11.51C1.65 11.29 1.04 10.90 1.08 10.86C1.09 10.85 1.22 10.88 1.38 10.92C3.11 11.36 5.30 11.19 7.55 10.44C8.91 9.99 9.99 9.49 12.63 8.11C15.63 6.53 17.13 6.13 18.56 6.55C19.86 6.92 20.62 8.03 20.33 9.12C20.22 9.57 19.80 10.06 19.46 10.17C19.39 10.19 19.39 10.18 19.48 9.99C19.92 9.11 19.36 8.17 18.22 7.86C17.90 7.78 17.03 7.78 16.62 7.86C15.57 8.09 14.35 8.64 11.81 10.03C8.25 11.98 6.71 12.45 4.64 12.24Z", Qt = 6e4, $t = 2e3, en = 1e4, tn = [1e3, 4e3], nn = S`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></svg>`, rn = S`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>`;
function an(e, t) {
	let n = Math.floor(e / 60), r = e % 60;
	return n ? V(t, "overview.hm", {
		h: n,
		m: r
	}) : V(t, "overview.m", { m: r });
}
function on(e) {
	let t = 2 * Math.PI * 26, n = Math.min(100, Math.max(0, e)) / 100;
	return S`<svg class="ring" width="68" height="68" viewBox="0 0 68 68" role="img" aria-label="${Math.round(e)}%">
    <circle cx="34" cy="34" r=${26} fill="none" stroke="var(--z-track)" stroke-width="8" />
    <circle cx="34" cy="34" r=${26} fill="none" stroke="var(--z-ok)" stroke-width="8" stroke-linecap="round"
      stroke-dasharray="${(t * n).toFixed(1)} ${t.toFixed(1)}" transform="rotate(-90 34 34)" />
    <text x="34" y="39" text-anchor="middle" font-size="15" font-weight="600" fill="var(--z-text)">${Math.round(e)}%</text>
  </svg>`;
}
function Q(e, t, n = !1, r = !1) {
	return S`<div class="stat">
    <span class="muted small">${e}</span
    ><span class="value ${n ? "muted" : ""} ${r ? "good" : ""}">${t}</span>
  </div>`;
}
var $ = class extends k {
	constructor(...e) {
		super(...e), this.narrow = !1, this.data = null, this.status = "loading", this.busy = "", this.error = null, this.planning = null, this.tab = "appliances", this.adding = !1, this.subscribing = !1, this.since = null, this.onChanged = () => {
			for (let e of tn) window.setTimeout(() => void this.resubscribe(), e);
		};
	}
	get language() {
		return tt(this.hass?.locale?.language ?? this.hass?.language);
	}
	get locale() {
		return this.hass?.locale?.language ?? this.hass?.language ?? "en";
	}
	connectedCallback() {
		super.connectedCallback(), this.addEventListener(Wt, this.onChanged), this.hass && this.subscribe();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.removeEventListener(Wt, this.onChanged), window.clearTimeout(this.retry), this.unsub?.(), this.unsub = void 0;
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
				let n = t - this.since < Qt;
				this.status = Ue(e) === "not_loaded" && !n ? "not_loaded" : "reloading", this.retry = window.setTimeout(() => {
					this.retry = void 0, this.subscribe();
				}, n ? $t : en);
			} finally {
				this.subscribing = !1;
			}
		}
	}
	render() {
		let e = this.language, t = this.data?.link.state, n = this.data?.appliances.find((e) => e.id === this.planning);
		return S`
      <header>
        <ha-menu-button
          .hass=${this.hass}
          .narrow=${this.narrow}
        ></ha-menu-button>
        <h1>${V(e, "title")}</h1>
        <nav>
          <button
            class="tab ${this.tab === "appliances" ? "on" : ""}"
            aria-pressed=${this.tab === "appliances" ? "true" : "false"}
            @click=${() => this.tab = "appliances"}
          >
            ${V(e, "tabs.overview")}
          </button>
          ${this.data?.chargers?.length ? S`<button
                class="tab ${this.tab === "charger" ? "on" : ""}"
                aria-pressed=${this.tab === "charger" ? "true" : "false"}
                @click=${() => this.tab = "charger"}
              >
                ${V(e, "tabs.charger")}
              </button>` : T}
          <button
            class="tab ${this.tab === "settings" ? "on" : ""}"
            aria-pressed=${this.tab === "settings" ? "true" : "false"}
            @click=${() => this.tab = "settings"}
          >
            ${nn}${V(e, "tabs.settings")}
          </button>
        </nav>
        ${t === "ok" ? S`<span class="link" title=${V(e, "link.ok")}
              ><span class="dot"></span
              ><span class="link-text">${V(e, "link.ok")}</span></span
            >` : T}
      </header>
      <main>
        ${this.tab === "settings" ? S`<zephyr-control-settings
              .hass=${this.hass}
              .language=${e}
              .data=${this.data}
              .controlVersion=${this.panel?.config?.version ?? null}
              .adding=${this.adding}
              ?dark=${!!this.hass?.themes?.darkMode}
              @dialog-closed=${() => {
			this.adding && (this.adding = !1, this.tab = "appliances");
		}}
            ></zephyr-control-settings>` : this.tab === "charger" && this.data?.chargers?.length ? S`${this.data.chargers.map((t) => S`<zephyr-control-charger
                  .hass=${this.hass}
                  .language=${e}
                  .data=${this.data}
                  .charger=${t}
                  ?dark=${!!this.hass?.themes?.darkMode}
                ></zephyr-control-charger>`)}` : this.body(e)}
      </main>
      ${n ? S`<zephyr-control-plan-dialog
            .hass=${this.hass}
            .appliance=${n}
            .language=${e}
            ?dark=${!!this.hass?.themes?.darkMode}
            @closed=${() => this.planning = null}
          ></zephyr-control-plan-dialog>` : T}
    `;
	}
	body(e) {
		let t = this.data;
		if (!t) {
			let t = this.status === "not_loaded" ? V(e, "not_loaded") : this.status === "reloading" ? V(e, "reloading") : V(e, "loading");
			return S`<div class="note ${this.status === "not_loaded" ? "bad" : ""}">
        ${t}
      </div>`;
		}
		if (!t.appliances.length && !t.chargers?.length) return this.empty(e);
		let n = t.appliances.filter((e) => !ut(e)), r = t.appliances.filter((e) => ut(e)), i = dt(t);
		return S`
      ${this.status === "reloading" ? S`<div class="note">${V(e, "reloading")}</div>` : T}
      ${t.link.state === "ok" ? T : S`<div class="note bad">${V(e, `link.${t.link.state}`)}</div>`}
      ${this.summary(e, t)}
      <zephyr-control-timeline
        ?dark=${!!this.hass?.themes?.darkMode}
        .hass=${this.hass}
        .language=${e}
        .data=${t}
        @plan-appliance=${(e) => this.planning = e.detail.id}
      ></zephyr-control-timeline>
      ${t.appliances.length ? S`<div class="section-head">
            <h2 class="section">${V(e, "overview.appliances")}</h2>
            ${i.length ? S`<button class="main" ?disabled=${this.busy !== ""} @click=${() => this.planTonight(i)}>
                  ${V(e, "overview.plan_tonight")}
                </button>` : T}
          </div>
          ${this.error?.id === "tonight" ? S`<div class="note bad">${V(e, "failed", { error: this.error.text })}</div>` : T}` : T}
      <div class="grid">
        ${n.map((t) => this.card(e, t))}
        ${(t.chargers ?? []).map((t) => this.chargerCard(e, t))}
        ${r.map((t) => this.quietRow(e, t))}
      </div>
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
			t.push(`${n.name}: ${M(e)}`);
		}
		t.length && (this.error = {
			id: "tonight",
			text: t.join("; ")
		}), this.busy = "";
	}
	summary(e, t) {
		let n = this.locale, r = Date.now(), { now: i, next: a } = ft(t), o = t.chargers?.[0], s = [], c = (e, t, n, r = !1) => S`<div class="tile">
        <span class="muted small">${e}</span>
        <span class="tile-value ${r ? "good" : ""}">${t}</span>
        ${n ? S`<span class="muted small">${n}</span>` : T}
      </div>`;
		if (i) {
			let t = ct(i.planned_finish, r);
			s.push(c(V(e, "overview.now"), i.name, t === null ? V(e, "state.running") : V(e, "overview.running_left", { time: an(t, e) })));
		} else o?.state === "charging" ? s.push(c(V(e, "overview.now"), o.name, `${V(e, "charger.state.charging")}${o.power_w ? ", " + N(o.power_w, n) : ""}`)) : s.push(c(V(e, "overview.now"), V(e, "overview.nothing"), V(e, "overview.nothing_runs")));
		if (a) {
			let t = R(a.planned_start ?? null, n), r = R(a.window_start, n);
			s.push(c(V(e, "overview.next"), t ? `${a.name} ${t}` : a.name, t ? a.planned_finish ? V(e, "overview.ready_at", { time: R(a.planned_finish, n) ?? "" }) : null : r ? V(e, "overview.from", { time: r }) : null));
		}
		if (o) {
			let t = o.soc == null ? V(e, `charger.state.${o.state}`) : `${Math.round(o.soc)}%`, n = F(o.ready_by) ?? o.default_ready_by ?? null;
			s.push(c(V(e, "tabs.charger"), t, n ? V(e, "charger.ready_by", { time: n }) : null));
		}
		let l = t.today?.saved_eur;
		return l == null ? t.today?.cost_eur != null && s.push(c(V(e, "overview.today"), B(t.today.cost_eur, n), null)) : s.push(c(V(e, "overview.saved_today"), B(l, n), V(e, "overview.vs_now"), !0)), S`<div class="tiles" style="--n:${s.length}">${s}</div>`;
	}
	empty(e) {
		let t = !!this.hass?.user?.is_admin;
		return S`<div class="empty">
      <svg width="72" height="72" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" fill-rule="evenodd" d=${Zt} />
      </svg>
      <h2>${V(e, "empty_title")}</h2>
      <p>${V(e, "empty_text")}</p>
      ${t ? S`<button
            class="main"
            @click=${() => {
			this.adding = !0, this.tab = "settings";
		}}
          >
            ${rn}${V(e, "settings.add")}
          </button>` : S`<p class="muted">${V(e, "empty_ask_admin")}</p>`}
    </div>`;
	}
	sub(e, t) {
		let n = this.locale;
		if (t.state === "running" || t.state === "starting") {
			let r = R(t.started_at, n), i = [];
			return r && i.push(V(e, "overview.started_at", { time: r })), t.done_by && i.push(V(e, "sub.done_by", { time: t.done_by }).toLowerCase()), i.length ? i.join(" · ") : null;
		}
		return t.done_by && t.state !== "done" ? V(e, "sub.done_by", { time: t.done_by }) : t.last_finished ? V(e, "sub.last_finished", { time: R(t.last_finished, n) ?? "" }) : t.done_by ? V(e, "sub.done_by", { time: t.done_by }) : null;
	}
	card(e, t) {
		let n = this.locale, r = Date.now(), i = He(t.reason), a = t.state === "waiting" ? Be(t.start_deadline, r) : null, o = [
			"planned",
			"waiting",
			"starting",
			"shadow"
		].includes(t.state), s = this.sub(e, t), c = st(t, r), l = t.state === "running" ? ct(t.planned_finish, r) : null, u = t.power_w != null && t.state === "running" ? N(t.power_w, n) : null;
		return S`
      <section class="card">
        <div class="head">
          ${I(t.kind)}
          <div class="title">
            <h3>${t.name}</h3>
            ${s ? S`<span class="muted small">${s}</span>` : T}
          </div>
          <span class="chip ${Re(t.state)}">${V(e, `state.${t.state}`)}</span>
        </div>
        ${i && [
			"waiting",
			"failed",
			"running"
		].includes(t.state) ? S`<div class="note ${t.state === "failed" ? "bad" : "warn"}">
              ${V(e, `reason.${i}`)}${a === null ? T : S` ${V(e, "left", { minutes: a })}`}
            </div>` : T}
        ${t.mode === "shadow" ? S`<div class="muted">${V(e, "shadow")}</div>` : T}
        ${u ? S`<div class="power"><span class="big">${u}</span><span class="muted">${V(e, "charger.now")}</span></div>` : T}
        ${c === null ? this.stats(e, t, o) : S`<div class="progress">
              <div class="progress-text">
                <span>${V(e, "overview.ready_at", { time: R(t.planned_finish, n) ?? "" })}</span>
                ${l === null ? T : S`<span class="muted">${V(e, "overview.left", { time: an(l, e) })}</span>`}
              </div>
              <div class="track"><div class="fill" style="width:${c}%"></div></div>
            </div>`}
        ${this.buttons(e, t)}
        ${this.error?.id === t.id ? S`<div class="note bad">
              ${V(e, "failed", { error: this.error.text })}
            </div>` : T}
      </section>
    `;
	}
	quietRow(e, t) {
		let n = [V(e, `state.${t.state}`).toLowerCase()];
		return t.last_finished && n.push(V(e, "sub.last_finished", { time: R(t.last_finished, this.locale) ?? "" }).toLowerCase()), S`<div class="quiet">
      ${I(t.kind, 32)}
      <span class="name">${t.name}</span>
      <span class="muted small grow">${n.join(" · ")}</span>
      ${t.mode === "control" ? S`<button @click=${() => this.act(t, "plan")}>${V(e, "button.plan")}</button>` : T}
    </div>`;
	}
	chargerCard(e, t) {
		let n = this.locale, r = F(t.ready_by) ?? t.default_ready_by ?? null, i = [V(e, `charger.mode.${t.mode}`).toLowerCase()];
		r && t.state !== "idle" && i.push(V(e, "charger.ready_by", { time: r }).toLowerCase());
		let a = t.state === "idle" ? null : N(t.power_w, n), o = [];
		return t.soc != null && t.soc_target != null && o.push(V(e, "overview.soc_to", {
			from: Math.round(t.soc),
			to: Math.round(t.soc_target)
		})), t.remaining_kwh != null && t.state !== "idle" && o.push(V(e, "overview.still", { energy: P(t.remaining_kwh, n) ?? "" })), S`<section class="card">
      <div class="head">
        ${I("charger")}
        <div class="title">
          <h3>${t.name}</h3>
          <span class="muted small">${i.join(" · ")}</span>
        </div>
        <span class="chip ${Ge(t)}">${V(e, Ke(t))}</span>
      </div>
      ${a || t.soc != null ? S`<div class="ev">
            ${t.soc == null ? T : on(t.soc)}
            <div class="ev-text">
              ${a ? S`<span class="big">${a}</span>` : T}
              ${o.length ? S`<span class="muted small">${o.join(" · ")}</span>` : T}
            </div>
          </div>` : T}
      <button class="link" @click=${() => this.tab = "charger"}>${V(e, "overview.to_charger")} →</button>
    </section>`;
	}
	stats(e, t, n) {
		let r = this.locale, i = [];
		if (n) {
			let n = R(t.planned_start, r);
			if (n) i.push(Q(V(e, t.state === "planned" ? "label.start" : "label.planned_start"), n));
			else {
				let n = R(t.window_start, r), a = R(t.window_end, r);
				n && a && i.push(Q(V(e, "label.window"), V(e, "label.window_value", {
					from: n,
					to: a
				})));
			}
			let a = R(t.planned_finish, r);
			a && i.push(Q(V(e, "label.finish"), a)), t.cost_eur !== null && i.push(Q(V(e, "label.cost"), B(t.cost_eur, r)));
			let o = lt(t);
			o !== null && t.state === "planned" && i.push(Q(V(e, "overview.saved"), B(o, r), !1, !0));
		}
		return i.length ? S`<div class="stats">${i}</div>` : T;
	}
	buttons(e, t) {
		let n = ze(t.state);
		return n.length ? S`<div class="actions">
      ${n.map((n) => {
			let r = n === "plan" && t.state === "planned" ? V(e, "button.change") : V(e, `button.${n}`);
			return S`<button
          class=${n === "cancel" ? "quiet" : n === "plan" && t.state !== "planned" ? "main" : ""}
          ?disabled=${this.busy !== ""}
          @click=${() => this.act(t, n)}
        >
          ${r}
        </button>`;
		})}
    </div>` : T;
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
					text: M(t)
				};
			} finally {
				this.busy = "";
			}
		}
	}
	static {
		this.styles = [H, o`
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
U([A({ attribute: !1 })], $.prototype, "hass", void 0), U([A({ type: Boolean })], $.prototype, "narrow", void 0), U([A({ attribute: !1 })], $.prototype, "panel", void 0), U([j()], $.prototype, "data", void 0), U([j()], $.prototype, "status", void 0), U([j()], $.prototype, "busy", void 0), U([j()], $.prototype, "error", void 0), U([j()], $.prototype, "planning", void 0), U([j()], $.prototype, "tab", void 0), U([j()], $.prototype, "adding", void 0), $ = U([L("zephyr-control-panel")], $);
export { tn as RESUBSCRIBE_AFTER_MS, $ as ZephyrControlPanel };
