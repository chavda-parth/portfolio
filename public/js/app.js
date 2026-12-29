function kt(){let e=globalThis.location.hash;return!e||e==="#"||e==="#/"?"/":e.slice(1)}function Q(e){let t=e.startsWith("/")?e:`/${e}`;globalThis.location.hash=t}function Me(e){function t(){let s=kt();if(s.startsWith("/projects/")){let n=s.slice(10).trim();if(n&&typeof e.projectDetail=="function"){e.projectDetail(n);return}}if(s.startsWith("/")&&Object.hasOwn(e,s)){let n=e[s];if(typeof n=="function"){n();return}}typeof e.notFound=="function"&&e.notFound(s)}globalThis.addEventListener("hashchange",t),t()}var Ue={firstBoot:!0,inspectedProjects:[],audioEnabled:!1,badgesUnlocked:[],finalBadgeConditionsMet:[]};function ge(e,t){return Array.isArray(e)?Array.from(new Set(e.filter(s=>typeof s=="string").map(s=>s.trim()).filter(Boolean))):t}function Ct(e){let t=structuredClone(Ue);if(!e||typeof e!="object"||Array.isArray(e))return t;let s=e;return{firstBoot:typeof s.firstBoot=="boolean"?s.firstBoot:t.firstBoot,inspectedProjects:ge(s.inspectedProjects,t.inspectedProjects),audioEnabled:typeof s.audioEnabled=="boolean"?s.audioEnabled:t.audioEnabled,badgesUnlocked:ge(s.badgesUnlocked,t.badgesUnlocked),finalBadgeConditionsMet:ge(s.finalBadgeConditionsMet,t.finalBadgeConditionsMet)}}var me="portfolio_visitor_state",be={set(e,t){try{let s=JSON.stringify(t);return localStorage.setItem(e,s),!0}catch(s){return console.error(`Failed to save "${e}" to localStorage`,s),!1}},get(e,t=null){try{let s=localStorage.getItem(e);return s!=null?JSON.parse(s):t}catch(s){return console.error(`Failed to read "${e}" from localstorage`,s),t}},reset(e){try{localStorage.removeItem(e)}catch(t){console.error(`Failed to remove "${e}" from localstorage`,t)}return Z=structuredClone(Ue),Ne(this.set(e,Z))}};function wt(){let e=be.get(me,null);return Ct(e)}var Z=wt(),he=!0;function Ne(e){let t=!!e;return he===t||(he=t,globalThis.dispatchEvent(new CustomEvent("portfolio:storage-changed",{detail:{persistent:t}}))),t}function ve(e){return Z=e,Ne(be.set(me,e))}function p(){return Z}function ye(){return he}function J(e){let t=p(),s=!!e;return t.audioEnabled===s?!1:(t.audioEnabled=s,ve(t),!0)}function Fe(){let e=p();return e.firstBoot?(e.firstBoot=!1,ve(e),!0):!1}function Se(e,t){if(typeof t!="string")return!1;let s=t.trim();if(!s)return!1;let n=p(),a=n[e];return!Array.isArray(a)||a.includes(s)?!1:(a.push(s),ve(n),!0)}function Oe(e){return Se("inspectedProjects",e)}function Re(e){return Se("badgesUnlocked",e)}function Ee(e){return Se("finalBadgeConditionsMet",e)}function De(){return be.reset(me)}var Tt={},ee=new Map;function _(){for(let[e,t]of Object.entries(Tt)){if(!t||ee.has(e))continue;let s=new Audio(t);s.preload="auto",ee.set(e,s)}}function z(e){if(!p().audioEnabled)return;ee.has(e)||_();let t=ee.get(e);if(!t)return;let s=t.cloneNode();s.volume=.5,s.play().catch(()=>{})}function _e(){z("cursor")}function x(){z("select")}function U(){z("back")}function ze(){z("error")}function Ge(){z("badge")}var y=[],v=-1,L=-1,Ce=null,G=null,te=null,we=null,F=!1,He=0,se={a:!1,b:!1},At=180,qe=.5;function ne(){return y[v]?.elements[L]??null}function H(e=document.getElementById("app-view"),t={}){if(ne()?.classList.remove("is-focused"),y=[],v=-1,L=-1,Ce=typeof t.onBack=="function"?t.onBack:null,te?.abort(),te=null,!e)return;let s=Array.from(e.querySelectorAll("[data-focus-group]"));if(s.length>0)for(let a of s){let o=Array.from(a.querySelectorAll("[data-focusable]"));if(o.length===0)continue;let i=a.dataset.focusGroup==="vertical"?"vertical":"horizontal";y.push({orientation:i,elements:o,lastIndex:-1})}else{let a=Array.from(e.querySelectorAll("[data-focusable]"));a.length>0&&y.push({orientation:"flat",elements:a,lastIndex:-1})}te=new AbortController;let{signal:n}=te;y.forEach((a,o)=>{a.elements.forEach((i,l)=>{i.addEventListener("pointerenter",()=>{(v!==o||L!==l)&&w(o,l,{playSound:!1,scrollIntoView:!1})},{signal:n})})}),t.autoFocusFirst&&y.length>0&&w(0,0,{playSound:!1,scrollIntoView:!1})}function w(e,t,{playSound:s=!0,scrollIntoView:n=!0}={}){let a=y[e];if(!a||a.elements.length===0)return;let o=Math.max(0,Math.min(t,a.elements.length-1));if(e===v&&o===L)return;ne()?.classList.remove("is-focused"),v=e,L=o,a.lastIndex=o;let i=a.elements[o];i.classList.add("is-focused"),i.focus({preventScroll:!0}),n&&i.scrollIntoView({block:"nearest",inline:"nearest",behavior:"smooth"}),s&&_e()}function Te(e,t){if(e)for(let s=0;s<y.length;s++){let n=y[s].elements.indexOf(e);if(n!==-1){w(s,n,t);return}}}function ke(e,t){return e.lastIndex>=0&&e.lastIndex<e.elements.length?e.lastIndex:Math.min(t,e.elements.length-1)}function Ve(e){if(y.length===0)return;if(v===-1){w(0,0);return}let t=y[v],s=y.length,n=t.elements.length;if(t.orientation==="flat"){let o=(L+(e==="right"||e==="down"?1:-1)+n)%n;w(v,o);return}if(t.orientation==="horizontal"){if(e==="left"){let a=(L-1+n)%n;w(v,a)}else if(e==="right"){let a=(L+1)%n;w(v,a)}else if((e==="up"||e==="down")&&s>1){let o=(v+(e==="down"?1:-1)+s)%s,i=y[o];w(o,ke(i,L))}return}if(t.orientation==="vertical"){if(e==="up")if(L>0)w(v,L-1);else if(s>1){let a=(v-1+s)%s,o=y[a],i=o.orientation==="vertical"?o.elements.length-1:ke(o,0);w(a,i)}else w(v,n-1);else if(e==="down")if(L<n-1)w(v,L+1);else if(s>1){let a=(v+1)%s,o=y[a],i=o.orientation==="vertical"?0:ke(o,0);w(a,i)}else w(v,0)}}function Ke(){let e=ne();e&&e.click()}function We(){if(Ce){U(),Ce();return}globalThis.location.hash&&globalThis.location.hash!=="#/"&&(U(),Q("/"))}var Lt={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down"};function Bt(e){let t=document.activeElement?.tagName;if(t==="INPUT"||t==="TEXTAREA")return;let s=Lt[e.key];if(s){y.length>0&&(e.preventDefault(),Ve(s));return}if(e.key==="Enter"){let n=ne();n&&document.activeElement!==n&&(e.preventDefault(),Ke())}else e.key==="Escape"&&(e.preventDefault(),We())}function Ye(){if(typeof navigator>"u"||typeof navigator.getGamepads!="function")return null;let e=navigator.getGamepads();if(!e)return null;for(let t of e)if(t&&t.connected)return t;return null}function $t(e){if(e.buttons[12]?.pressed)return"up";if(e.buttons[13]?.pressed)return"down";if(e.buttons[14]?.pressed)return"left";if(e.buttons[15]?.pressed)return"right";let t=e.axes[0]??0,s=e.axes[1]??0;return Math.abs(t)>qe||Math.abs(s)>qe?Math.abs(t)>=Math.abs(s)?t>0?"right":"left":s>0?"down":"up":null}function Xe(e){let t=Ye(),s=!!t;if(s!==F&&(F=s,typeof G=="function"&&G(F,t?.id||"")),t){let n=!!t.buttons[0]?.pressed,a=!!t.buttons[1]?.pressed,o=$t(t);o&&e-He>At&&(Ve(o),He=e),n&&!se.a&&Ke(),a&&!se.b&&We(),se={a:n,b:a}}else se={a:!1,b:!1};we=globalThis.requestAnimationFrame(Xe)}function Qe({onGamepadChange:e}={}){G=e||null,globalThis.addEventListener("keydown",Bt),typeof navigator<"u"&&typeof navigator.getGamepads=="function"&&(globalThis.addEventListener("gamepadconnected",t=>{F||(F=!0,G?.(!0,t.gamepad?.id||""))}),globalThis.addEventListener("gamepaddisconnected",()=>{!!!Ye()&&F&&(F=!1,G?.(!1,""))}),we===null&&(we=globalThis.requestAnimationFrame(Xe)))}async function q(){let e=await fetch("./data/projects.json");if(!e.ok)throw new Error("Could not fetch projects.");return e.json()}async function Ze(){let e=await fetch("./data/profile.json");if(!e.ok)throw new Error("Could not fetch profile.");return e.json()}async function Je(){let e=await fetch("./data/tech-tree.json");if(!e.ok)throw new Error("Could not fetch tech tree.");return e.json()}async function ae(){let e=await fetch("./data/visitor-badges.json");if(!e.ok)throw new Error("Could not fetch visitor badges.");return e.json()}async function et(e){return(await q()).find(s=>s.slug===e)??null}function r(e=""){return String(e).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;")}function V(e="",{httpsOnly:t=!1}={}){if(typeof e!="string")return null;let s=e.trim();if(!s||s.startsWith("//")||s.startsWith("/\\"))return null;let a=/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(s)?s:`https://${s}`;try{let o=new URL(a);return t&&o.protocol!=="https:"||o.protocol!=="https:"&&o.protocol!=="http:"?null:o.href}catch{return null}}function Ae(e){if(typeof e!="string")return null;let t=e.trim();if(!t)return null;if(t.startsWith("./")||t.startsWith("/")&&!t.startsWith("//")&&!t.startsWith("/\\"))try{let s=new URL(t,globalThis.location.origin);return s.origin===globalThis.location.origin?`${s.pathname}${s.search}${s.hash}`:null}catch{return null}return null}function oe(e){let t=Ae(e);if(t)return t;if(typeof e!="string")return null;let s=e.trim();if(!s)return null;try{let n=new URL(s);return n.protocol==="https:"?n.href:null}catch{return null}}var xt=[{href:"#/profile",icon:"\u{1F464}",label:"Profile"},{href:"#/tech-tree",icon:"\u{1F333}",label:"Tech Tree"},{href:"#/visitor-badges",icon:"\u{1F3C6}",label:"Badges"},{href:"#/settings",icon:"\u2699\uFE0F",label:"Settings"},{href:"#/contact",icon:"\u2709\uFE0F",label:"Contact"}];function It(e,t,s){let n=String(t+1).padStart(2,"0"),o=s.includes(e.slug)?"PLAYED":"NEW",i=Array.isArray(e.stack)?e.stack.map(l=>`<span class="stack-pill">${r(l)}</span>`).join(""):"";return`
    <a
      href="#/projects/${encodeURIComponent(e.slug)}"
      class="cartridge-card"
      data-focusable
    >
      <div class="cartridge-art">
        <span class="cartridge-index">CART ${n}</span>
        <span class="cartridge-status">${o}</span>
      </div>
      <div class="cartridge-body">
        <h2 class="cartridge-title">${r(e.title)}</h2>
        <p class="cartridge-tagline">${r(e.tagline)}</p>
        <div class="stack-pills">${i}</div>
      </div>
    </a>
  `}async function tt(){let{inspectedProjects:e=[]}=p(),t="";try{let n=await q();Array.isArray(n)&&n.length>0?t=n.map((a,o)=>It(a,o,e)).join(""):t='<p class="cartridge-tagline">No cartridges inserted yet.</p>'}catch(n){console.error("Failed to load projects for Home Launcher:",n),t='<p class="cartridge-tagline">Could not load project cartridges.</p>'}let s=xt.map(n=>`
      <a href="${n.href}" class="applet-btn" data-focusable>
        <span class="applet-icon" aria-hidden="true">${n.icon}</span>
        <span class="applet-label">${n.label}</span>
      </a>
    `).join("");return`
    <section class="home-launcher" aria-label="Home Launcher">
      <div>
        <h1 class="launcher-section-label">Inserted Cartridges</h1>
        <div class="cartridge-shelf" role="list" data-focus-group="horizontal">
          ${t}
        </div>
      </div>

      <nav class="applet-dock" aria-label="System Applets" data-focus-group="horizontal">
        ${s}
      </nav>
    </section>
  `}function Pt(e=""){try{return decodeURIComponent(e)}catch{return e}}function Le(e=""){return`
    <section class="error-card" aria-label="Cartridge Not Found">
      <span class="error-code">ERR 404 // CARTRIDGE NOT FOUND</span>
      <h1 class="detail-title">No Cartridge Detected</h1>
      <p class="detail-tagline">
        The system could not locate a project or applet at:
      </p>
      <code class="error-path">${r(e)}</code>
      <div class="detail-actions" data-focus-group="horizontal">
        <a href="#/" class="console-btn console-btn--primary" data-focusable>
          \u2190 Return to Home Launcher
        </a>
      </div>
    </section>
  `}async function st(e){let t=Pt(e),s=await et(t);if(!s)return{html:Le(`/projects/${t}`),isNotFound:!0};Oe(s.slug);let n=Array.isArray(s.stack)?s.stack.map(h=>`<span class="stack-pill">${r(h)}</span>`).join(""):"",a=Array.isArray(s.screenshots)?s.screenshots.map(h=>oe(h)).filter(h=>h!==null):[],o=a.length>0?`
        <div class="detail-panel">
          <h2 class="launcher-section-label">Captures</h2>
          <div class="detail-gallery">
            ${a.map((h,S)=>`
                  <img
                    class="detail-screenshot"
                    src="${r(h)}"
                    alt="${r(s.title)} screenshot ${S+1}"
                    loading="lazy"
                  />
                `).join("")}
          </div>
        </div>
      `:"",i=Ae(s.demoEmbedUrl),l=i?`
      <div class="detail-panel">
        <h2 class="launcher-section-label">Interactive Preview</h2>
        <iframe
          class="detail-demo-frame"
          src="${r(i)}"
          title="${r(s.title)} interactive demo"
          sandbox="allow-scripts"
          referrerpolicy="no-referrer"
          loading="lazy"
        ></iframe>
      </div>
    `:"",f=V(s.liveUrl),d=V(s.repoUrl),c=[f?`<a href="${r(f)}" class="console-btn console-btn--primary" target="_blank" rel="noopener noreferrer" data-focusable>Launch Live Demo \u2197</a>`:"",d?`<a href="${r(d)}" class="console-btn" target="_blank" rel="noopener noreferrer" data-focusable>View Repository \u2197</a>`:""].filter(Boolean).join(""),T=c?`
      <div class="detail-actions" data-focus-group="horizontal" aria-label="Project Links">
        ${c}
      </div>
    `:"";return{html:`
    <article class="detail-screen" aria-label="${r(s.title)}">
      <div class="detail-topbar" data-focus-group="horizontal">
        <a href="#/" class="console-btn" data-focusable>\u2190 Back to Launcher</a>
        <span class="cartridge-status">PLAYED</span>
      </div>

      <header class="detail-hero">
        <div class="detail-meta">
          <span class="cartridge-index">CARTRIDGE // ${r(s.slug)}</span>
        </div>
        <h1 class="detail-title">${r(s.title)}</h1>
        <p class="detail-tagline">${r(s.tagline)}</p>
        <div class="stack-pills">${n}</div>
      </header>

      <section class="detail-panel">
        <h2 class="launcher-section-label">Overview</h2>
        <p class="detail-description">${r(s.description)}</p>
      </section>

      ${o}
      ${l}
      ${T}
    </article>
  `,isNotFound:!1}}function jt(e=""){let t=String(e).trim().split(/\s+/).filter(Boolean);return t.length===0?"P1":t.length===1?t[0].slice(0,2).toUpperCase():`${t[0][0]}${t[t.length-1][0]}`.toUpperCase()}function Mt(e){try{let t=new URL(e).hostname.replace(/^www\./,"").toLowerCase();return t==="github.com"||t.endsWith(".github.com")?"GitHub":t==="linkedin.com"||t.endsWith(".linkedin.com")?"LinkedIn":t==="x.com"||t==="twitter.com"?"X / Twitter":t==="itch.io"||t.endsWith(".itch.io")?"itch.io":t}catch{return"Profile Link"}}function nt(e){return!Array.isArray(e)||e.length===0?'<span class="stack-pill">None listed</span>':e.filter(t=>typeof t=="string"&&!!t.trim()).map(t=>`<span class="stack-pill">${r(t.trim())}</span>`).join("")}async function at(){let e=await Ze(),t=p(),s=e?.name||"Player One",n=e?.role||"Developer",a=e?.bio||"",o=e?.info&&typeof e.info=="object"?e.info:{},i=jt(s),l=o.humanType||"Explorer",f=Array.isArray(o.skills)?o.skills:[],d=Array.isArray(o.interests)?o.interests:[],T=(Array.isArray(o.socials)?o.socials:Array.isArray(e?.socials)?e.socials:[]).map(g=>V(g)).filter(g=>g!==null).map(g=>`<a href="${r(g)}" class="console-btn" target="_blank" rel="noopener noreferrer" data-focusable>${r(Mt(g))} \u2197</a>`).join(""),k=oe(e?.resumeUrl||o.resumeUrl||""),h=k?`<a href="${r(k)}" class="console-btn console-btn--primary" download target="_blank" rel="noopener noreferrer" data-focusable>Download Resume \u2197</a>`:'<span class="console-btn console-btn--disabled" aria-disabled="true">Resume (Coming Soon)</span>',S=[{label:"Class",value:n},{label:"Archetype",value:l},{label:"Cartridges Played",value:String(t.inspectedProjects.length)},{label:"Badges Unlocked",value:String(t.badgesUnlocked.length)}].map(({label:g,value:A})=>`
        <div class="profile-stat-row">
          <dt class="profile-stat-label">${r(g)}</dt>
          <dd class="profile-stat-value">${r(A)}</dd>
        </div>
      `).join("");return`
    <article class="detail-screen" aria-label="Player Profile">
      <div class="detail-topbar" data-focus-group="horizontal">
        <a href="#/" class="console-btn" data-focusable>\u2190 Back to Launcher</a>
        <span class="cartridge-status">PLAYER 01</span>
      </div>

      <header class="detail-hero">
        <div class="profile-header">
          <div class="profile-avatar" aria-hidden="true">${r(i)}</div>
          <div class="profile-identity">
            <span class="cartridge-index">PLAYER PROFILE</span>
            <h1 class="detail-title">${r(s)}</h1>
            <p class="detail-tagline">${r(n)}</p>
          </div>
        </div>
      </header>

      <section class="detail-panel">
        <h2 class="launcher-section-label">Bio</h2>
        <p class="detail-description">${r(a)}</p>
      </section>

      <div class="profile-grid">
        <section class="detail-panel">
          <h2 class="launcher-section-label">Character Stats</h2>
          <dl class="profile-stat-list">
            ${S}
          </dl>
        </section>

        <section class="detail-panel">
          <h2 class="launcher-section-label">Loadout</h2>
          <div class="profile-stat-list">
            <div class="profile-stat-row">
              <span class="profile-stat-label">Skills</span>
              <div class="stack-pills">${nt(f)}</div>
            </div>
            <div class="profile-stat-row">
              <span class="profile-stat-label">Interests</span>
              <div class="stack-pills">${nt(d)}</div>
            </div>
          </div>
        </section>
      </div>

      <div class="detail-actions" data-focus-group="horizontal" aria-label="Profile Links">
        ${h}
        ${T}
      </div>
    </article>
  `}function Ut(e,t){let s=new Map;for(let n of e)s.set(n.id,new Set);if(!Array.isArray(t))return s;for(let n of t){if(!Array.isArray(n)||n.length!==2)continue;let[a,o]=n;if(typeof a!="string"||typeof o!="string"||a===o)continue;let i=s.get(a),l=s.get(o);!i||!l||(i.add(o),l.add(a))}return s}function Nt(e){let t=new Map;for(let s of e){let n=typeof s.category=="string"&&s.category.trim()?s.category.trim():"General",a=t.get(n);a?a.push(s):t.set(n,[s])}return t}function ot(e,t){if(!e)return`
      <div class="tech-inspector-header">
        <span class="cartridge-index">NODE INSPECTOR</span>
        <h2 class="tech-inspector-title">Select a Skill</h2>
      </div>
      <p class="detail-description">
        Pick any node in the tree to view notes and highlight connected tools.
      </p>
    `;let s=t.length>0?t.map(n=>`
              <button
                type="button"
                class="tech-link-btn"
                data-jump-node="${r(n.id)}"
              >
                ${r(n.label)} \u2192
              </button>
            `).join(""):'<span class="stack-pill">No direct links</span>';return`
    <div class="tech-inspector-header">
      <span class="cartridge-index">${r(e.category||"Skill")}</span>
      <h2 class="tech-inspector-title">${r(e.label)}</h2>
    </div>
    <p class="detail-description">
      ${r(e.notes||"No additional notes recorded for this node.")}
    </p>
    <div>
      <h3 class="launcher-section-label">
        Connected Skills (${t.length})
      </h3>
      <div class="tech-connections-list">
        ${s}
      </div>
    </div>
  `}async function rt(){let e=await Je(),s=(Array.isArray(e?.nodes)?e.nodes:[]).filter(d=>!!(d&&typeof d.id=="string"&&d.id.trim()));if(s.length===0)return{html:`
        <article class="detail-screen" aria-label="Tech Tree">
          <div class="detail-topbar" data-focus-group="horizontal">
            <a href="#/" class="console-btn" data-focusable>\u2190 Back to Launcher</a>
            <span class="cartridge-status">0 NODES</span>
          </div>
          <section class="detail-panel">
            <h1 class="detail-title">Tech Tree</h1>
            <p class="detail-description">No skill nodes are configured yet.</p>
          </section>
        </article>
      `};let n=new Map(s.map(d=>[d.id,d])),a=Ut(s,e?.connections),o=Nt(s),i=Array.from(o.entries()).map(([d,c])=>{let T=c.map(k=>{let h=a.get(k.id)?.size??0,S=h===1?"1 link":`${h} links`;return`
            <button
              type="button"
              class="tech-node"
              data-node-id="${r(k.id)}"
              data-focusable
              aria-pressed="false"
            >
              <span class="tech-node-label">${r(k.label)}</span>
              <span class="tech-node-meta">${r(S)}</span>
            </button>
          `}).join("");return`
        <section class="detail-panel" aria-label="${r(d)}">
          <h2 class="launcher-section-label">${r(d)}</h2>
          <div class="tech-node-row" data-focus-group="horizontal">
            ${T}
          </div>
        </section>
      `}).join(""),l=`
    <article class="detail-screen" aria-label="Interactive Tech Tree">
      <div class="detail-topbar" data-focus-group="horizontal">
        <a href="#/" class="console-btn" data-focusable>\u2190 Back to Launcher</a>
        <span class="cartridge-status" id="tech-inspect-status">
          1 / ${s.length} INSPECTED
        </span>
      </div>

      <header class="detail-hero">
        <span class="cartridge-index">SYSTEM APPLET // SKILL GRAPH</span>
        <h1 class="detail-title">Tech Tree</h1>
        <p class="detail-tagline">
          Select a node to inspect notes and highlight connected languages and engines.
        </p>
        <div class="tech-legend" aria-hidden="true">
          <span class="tech-legend-item">
            <span class="tech-dot tech-dot--selected"></span> Selected
          </span>
          <span class="tech-legend-item">
            <span class="tech-dot tech-dot--connected"></span> Connected
          </span>
          <span class="tech-legend-item">
            <span class="tech-dot"></span> Other
          </span>
        </div>
      </header>

      <div class="tech-tree-layout">
        <div class="tech-tiers">
          ${i}
        </div>

        <aside
          class="detail-panel tech-inspector"
          id="tech-inspector"
          aria-live="polite"
        >
          ${ot(null,[])}
        </aside>
      </div>
    </article>
  `;function f(d){let c=d.querySelector("#tech-inspector"),T=d.querySelector("#tech-inspect-status"),k=Array.from(d.querySelectorAll(".tech-node")),h=null,S=new Set,g=!1;function A(m,{silent:B=!1,focusButton:E=!1}={}){let C=n.get(m);if(!C)return;let O=h!==m;h=m,S.add(m);let $=a.get(m)??new Set,I=Array.from($).map(b=>n.get(b)).filter(b=>b!==void 0);for(let b of k){let D=b.dataset.nodeId??"",P=D===m,X=$.has(D);b.classList.toggle("is-selected",P),b.classList.toggle("is-connected",X),b.classList.toggle("is-dimmed",!P&&!X),b.setAttribute("aria-pressed",String(P)),P&&E&&(b.focus({preventScroll:!0}),b.scrollIntoView({block:"nearest",behavior:"smooth"}))}c&&(c.innerHTML=ot(C,I)),T&&(T.textContent=`${S.size} / ${s.length} INSPECTED`),!B&&O&&x(),!g&&S.size===s.length&&(g=!0,globalThis.dispatchEvent(new CustomEvent("portfolio:tech-tree-complete")))}d.addEventListener("click",m=>{let B=m.target instanceof Element?m.target:null;if(!B)return;let E=B.closest(".tech-node");if(E&&d.contains(E)&&E.dataset.nodeId){A(E.dataset.nodeId);return}let C=B.closest("[data-jump-node]");C&&d.contains(C)&&C.dataset.jumpNode&&A(C.dataset.jumpNode,{focusButton:!0})}),A(s[0].id,{silent:!0})}return{html:l,onMount:f}}var Ft=3,it=4e3,Ot=260,Rt=5e3,lt={initial_boot:"\u{1F579}\uFE0F",projects_inspected:"\u{1F5C2}\uFE0F",audio_enabled:"\u{1F50A}",gamepad_detected:"\u{1F3AE}",full_site_discovered:"\u{1F451}"},ct=Object.freeze(["projects-all","profile","tech-tree-complete","settings","contact"]),ce=[],re=0,Be=new Map,R=new Set,ie=null,le=null;function Dt(){return!!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches}function $e(e){let t=typeof e?.icon=="string"?e.icon.trim():"";if(t&&t.toLowerCase()!=="placeholder")return t;let s=typeof e?.conditionKey=="string"?e.conditionKey.trim():"";return Object.hasOwn(lt,s)?lt[s]:"\u{1F3C6}"}function _t(e,t){let s=!1,n=()=>{s||(s=!0,e.remove(),t())};if(Dt()){n();return}e.classList.add("toast--leaving"),e.addEventListener("animationend",n,{once:!0}),globalThis.setTimeout(n,Ot)}function zt({eyebrow:e,title:t,message:s,icon:n}){let a=document.createElement("div");a.className="toast",a.setAttribute("role","status");let o=document.createElement("span");o.className="toast-icon",o.setAttribute("aria-hidden","true"),o.textContent=n;let i=document.createElement("div");if(i.className="toast-body",e){let f=document.createElement("span");f.className="toast-eyebrow",f.textContent=e,i.appendChild(f)}let l=document.createElement("strong");if(l.className="toast-title",l.textContent=t,i.appendChild(l),s){let f=document.createElement("p");f.className="toast-message",f.textContent=s,i.appendChild(f)}return a.append(o,i),a}function dt(){let e=document.getElementById("toasts");if(!e){ce.length=0;return}for(;re<Ft&&ce.length>0;){let t=ce.shift();if(!t)break;re+=1;let s=zt(t);e.appendChild(s),globalThis.setTimeout(()=>{_t(s,()=>{re=Math.max(0,re-1),dt()})},t.durationMs)}}function xe({title:e,message:t="",icon:s="\u{1F3C6}",eyebrow:n="Notification",durationMs:a=it}={}){let o=typeof e=="string"?e.trim():"";if(!o)return;let i=typeof a=="number"&&a>0?a:it;ce.push({eyebrow:typeof n=="string"?n.trim():"",title:o,message:typeof t=="string"?t.trim():"",icon:typeof s=="string"&&s.trim()?s.trim():"\u{1F3C6}",durationMs:i}),dt()}function K(e){let t=Be.get(e);return!t||!Re(t.id)?!1:(Ge(),xe({eyebrow:"Badge Unlocked",title:t.title||t.id,message:t.description||"",icon:$e(t)}),globalThis.dispatchEvent(new CustomEvent("portfolio:badge-unlocked",{detail:{badge:t}})),!0)}function Ie(){let e=Be.get("initial_boot");!e||p().badgesUnlocked.includes(e.id)||(le!==null&&globalThis.clearTimeout(le),le=globalThis.setTimeout(()=>{le=null,Fe(),K("initial_boot")},Rt))}async function de(){return ie||(ie=(async()=>{let[e,t]=await Promise.allSettled([ae(),q()]);if(e.status!=="fulfilled"||!Array.isArray(e.value))throw new Error("Could not initialize visitor badges.");let s=new Map;for(let n of e.value)n&&typeof n.id=="string"&&n.id.trim()&&typeof n.conditionKey=="string"&&n.conditionKey.trim()&&s.set(n.conditionKey.trim(),n);return Be=s,t.status==="fulfilled"&&Array.isArray(t.value)?R=new Set(t.value.map(n=>typeof n?.slug=="string"?n.slug.trim():"").filter(Boolean)):R=new Set,!0})().catch(e=>(ie=null,console.error("Badge engine initialization failed:",e),!1))),await ie}function Pe(){let e=p();if(e.audioEnabled&&K("audio_enabled"),R.size>0){let n=e.inspectedProjects.filter(o=>R.has(o)).length,a=Math.min(2,R.size);n>=a&&K("projects_inspected"),n>=R.size&&Ee("projects-all")}let t=new Set(e.finalBadgeConditionsMet);ct.every(n=>t.has(n))&&K("full_site_discovered")}async function ut(){return await de()?(Ie(),Pe(),!0):!1}async function W(){await de()&&Pe()}async function Y(e){!ct.includes(e)||(Ee(e),!await de())||Pe()}async function pt(){await de()&&K("gamepad_detected")}function ft(e,t){let s=new Set(t);return e.reduce((n,a)=>s.has(a.id)?n+1:n,0)}function Gt(e,t){let s=t?"is-unlocked":"is-locked",n=t?"Unlocked":"Locked",a=$e(e);return`
    <article
      class="badge-card ${s}"
      data-badge-id="${r(e.id)}"
      data-focusable
      tabindex="0"
    >
      <div class="badge-card-icon" aria-hidden="true">${r(a)}</div>
      <div class="badge-card-body">
        <div class="badge-card-head">
          <h2 class="badge-card-title">${r(e.title||e.id)}</h2>
          <span class="badge-state-pill">${n}</span>
        </div>
        <p class="badge-card-desc">
          ${r(e.description||"Explore the portfolio to unlock this badge.")}
        </p>
      </div>
    </article>
  `}async function gt(){let e=await ae(),t=(Array.isArray(e)?e:[]).filter(c=>!!(c&&typeof c.id=="string"&&c.id.trim())).map(c=>({...c,id:c.id.trim()}));if(t.length===0)return{html:`
        <article class="detail-screen" aria-label="Visitor Badges">
          <div class="detail-topbar" data-focus-group="horizontal">
            <a href="#/" class="console-btn" data-focusable>\u2190 Back to Launcher</a>
            <span class="cartridge-status">0 / 0 UNLOCKED</span>
          </div>
          <section class="detail-panel">
            <h1 class="detail-title">Visitor Badges</h1>
            <p class="detail-description">No visitor badges are configured yet.</p>
          </section>
        </article>
      `};let s=p(),n=new Set(s.badgesUnlocked),a=t.length,o=ft(t,s.badgesUnlocked),i=Math.round(o/a*100),l=t.map(c=>Gt(c,n.has(c.id))).join(""),f=`
    <article class="detail-screen" aria-label="Visitor Badges">
      <div class="detail-topbar" data-focus-group="horizontal">
        <a href="#/" class="console-btn" data-focusable>\u2190 Back to Launcher</a>
        <span class="cartridge-status" id="badges-status-pill">
          ${o} / ${a} UNLOCKED
        </span>
      </div>

      <header class="detail-hero">
        <span class="cartridge-index">SYSTEM APPLET // ACHIEVEMENTS</span>
        <h1 class="detail-title">Visitor Badges</h1>
        <p class="detail-tagline">
          Meta-game milestones unlocked locally as you explore Portfolio OS.
        </p>

        <div class="badges-progress-wrap">
          <div class="badges-progress-meta">
            <span id="badges-progress-label">
              ${o} of ${a} badges unlocked
            </span>
            <span id="badges-progress-percent">${i}%</span>
          </div>
          <progress
            id="badges-progress-bar"
            class="badges-progress-bar"
            max="${a}"
            value="${o}"
            aria-label="Visitor badge completion"
          ></progress>
        </div>
      </header>

      <section class="badges-grid" data-focus-group="horizontal" aria-label="Badge Collection">
        ${l}
      </section>
    </article>
  `;function d(c){let T=c.querySelector("#badges-status-pill"),k=c.querySelector("#badges-progress-label"),h=c.querySelector("#badges-progress-percent"),S=c.querySelector("#badges-progress-bar"),g=new Map(Array.from(c.querySelectorAll("[data-badge-id]")).map(m=>[m.dataset.badgeId??"",m]));function A(){let m=p().badgesUnlocked,B=new Set(m);for(let[O,$]of g.entries()){let I=B.has(O);$.classList.toggle("is-unlocked",I),$.classList.toggle("is-locked",!I);let b=$.querySelector(".badge-state-pill");b&&(b.textContent=I?"Unlocked":"Locked")}let E=ft(t,m),C=Math.round(E/a*100);T&&(T.textContent=`${E} / ${a} UNLOCKED`),k&&(k.textContent=`${E} of ${a} badges unlocked`),h&&(h.textContent=`${C}%`),S&&(S.value=E)}return globalThis.addEventListener("portfolio:badge-unlocked",A),()=>{globalThis.removeEventListener("portfolio:badge-unlocked",A)}}return{html:f,onMount:d}}function ht(){return typeof globalThis.matchMedia=="function"?globalThis.matchMedia("(prefers-reduced-motion: reduce)"):null}function Ht(){try{let e="__portfolio_storage_probe__";return globalThis.localStorage.setItem(e,"1"),globalThis.localStorage.removeItem(e),!0}catch{return!1}}function qt(){return ye()&&Ht()?{label:"Persistent",variant:"active"}:{label:"Session Only",variant:"warn"}}var vt={label:"Not Detected",variant:"muted",title:"Connect a controller and press any button to activate."};function yt(e=""){return{label:"Connected",variant:"active",title:e?`Controller: ${e}`:"Controller connected"}}function mt(){if(typeof navigator>"u"||typeof navigator.getGamepads!="function")return{label:"Unsupported",variant:"muted",title:"Gamepad API is unavailable in this browser"};try{let e=navigator.getGamepads();if(e){for(let t of e)if(t&&t.connected)return yt(t.id)}}catch{return{label:"Unavailable",variant:"warn",title:"Gamepad access is restricted in this context"}}return vt}function bt(e){let t=e.inspectedProjects.length,s=e.badgesUnlocked.length;return`${t} ${t===1?"project":"projects"} inspected \xB7 ${s} ${s===1?"badge":"badges"} unlocked`}function ue(e,t,s="muted",n=""){e&&(e.textContent=t,e.classList.toggle("settings-pill--active",s==="active"),e.classList.toggle("settings-pill--warn",s==="warn"),n?e.title=n:e.removeAttribute("title"))}function St(){let e=p(),t=!!e.audioEnabled,s=!!ht()?.matches,n=qt(),a=mt(),o=`
    <article class="detail-screen" aria-label="System Settings">
      <div class="detail-topbar" data-focus-group="horizontal">
        <a href="#/" class="console-btn" data-focusable>\u2190 Back to Launcher</a>
        <span class="cartridge-status" id="settings-progress-pill">
          ${r(bt(e))}
        </span>
      </div>

      <header class="detail-hero">
        <span class="cartridge-index">SYSTEM APPLET // PREFERENCES</span>
        <h1 class="detail-title">System Settings</h1>
        <p class="detail-tagline">
          Configure audio feedback, inspect live environment status, or wipe local save data.
        </p>
      </header>

      <div class="settings-grid">
        <section class="detail-panel" aria-label="Audio Preferences">
          <h2 class="launcher-section-label">Audio</h2>
          <div class="settings-row" data-focus-group="horizontal">
            <div class="settings-row-info">
              <span class="settings-row-title">UI Sound Effects</span>
              <span class="settings-row-desc">
                Starts muted by default. Toggling on enables menu blips and badge chimes.
              </span>
            </div>
            <button
              type="button"
              id="settings-audio-btn"
              class="console-btn${t?" console-btn--primary":""}"
              aria-pressed="${t}"
              data-focusable
            >
              ${t?"\u{1F50A} SFX: ON":"\u{1F507} SFX: OFF"}
            </button>
          </div>
        </section>

        <section class="detail-panel" aria-label="System Diagnostics">
          <h2 class="launcher-section-label">System Status</h2>
          <dl class="settings-status-list">
            <div class="settings-status-row">
              <dt class="settings-status-label">Sound Effects</dt>
              <dd class="settings-status-value">
                <span
                  id="settings-audio-status"
                  class="settings-pill${t?" settings-pill--active":""}"
                >
                  ${t?"Active":"Muted"}
                </span>
              </dd>
            </div>
            <div class="settings-status-row">
              <dt class="settings-status-label">Motion Mode</dt>
              <dd class="settings-status-value">
                <span
                  id="settings-motion-status"
                  class="settings-pill${s?" settings-pill--active":""}"
                >
                  ${s?"Reduced":"Standard"}
                </span>
              </dd>
            </div>
            <div class="settings-status-row">
              <dt class="settings-status-label">Controller</dt>
              <dd class="settings-status-value">
                <span
                  id="settings-gamepad-status"
                  class="settings-pill${a.variant==="active"?" settings-pill--active":a.variant==="warn"?" settings-pill--warn":""}"
                  title="${r(a.title??"")}"
                >
                  ${r(a.label)}
                </span>
              </dd>
            </div>
            <div class="settings-status-row">
              <dt class="settings-status-label">Save Storage</dt>
              <dd class="settings-status-value">
                <span
                  id="settings-storage-status"
                  class="settings-pill${n.variant==="active"?" settings-pill--active":" settings-pill--warn"}"
                >
                  ${r(n.label)}
                </span>
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <section
        class="detail-panel settings-danger-panel"
        aria-label="Save Data Management"
        data-focus-group="horizontal"
      >
        <h2 class="launcher-section-label">Save Data</h2>
        <div class="settings-row">
          <div class="settings-row-info">
            <span class="settings-row-title">Reset Visitor Progress</span>
            <span class="settings-row-desc" id="settings-reset-summary">
              Clears inspected cartridges, unlocked badges, discovery milestones, and resets SFX to OFF.
            </span>
          </div>
          <button
            type="button"
            id="settings-reset-trigger"
            class="console-btn console-btn--danger"
            data-focusable
          >
            Reset Save Data
          </button>
        </div>

        <div
          id="settings-confirm-box"
          class="settings-confirm-box"
          role="region"
          aria-labelledby="settings-confirm-msg"
          hidden
        >
          <p id="settings-confirm-msg" class="settings-confirm-text">
            Erase all local Portfolio OS progress? This resets badges, visited projects, and audio preferences.
          </p>
          <div class="settings-confirm-actions">
            <button
              type="button"
              id="settings-cancel-reset"
              class="console-btn"
              aria-describedby="settings-confirm-msg"
            >
              Cancel
            </button>
            <button
              type="button"
              id="settings-confirm-reset"
              class="console-btn console-btn--danger"
              aria-describedby="settings-confirm-msg"
            >
              Yes, Reset Everything
            </button>
          </div>
        </div>
      </section>
    </article>
  `;function i(l){let f=document.getElementById("app-view"),d=l.querySelector("#settings-audio-btn"),c=l.querySelector("#settings-audio-status"),T=l.querySelector("#settings-motion-status"),k=l.querySelector("#settings-gamepad-status"),h=l.querySelector("#settings-storage-status"),S=l.querySelector("#settings-progress-pill"),g=l.querySelector("#settings-reset-trigger"),A=l.querySelector("#settings-confirm-box"),m=l.querySelector("#settings-cancel-reset"),B=l.querySelector("#settings-confirm-reset"),E=ht(),C=!1;function O(){let u=!!p().audioEnabled;d&&(d.setAttribute("aria-pressed",String(u)),d.textContent=u?"\u{1F50A} SFX: ON":"\u{1F507} SFX: OFF",d.classList.toggle("console-btn--primary",u)),ue(c,u?"Active":"Muted",u?"active":"muted")}function $(){let u=!!E?.matches;ue(T,u?"Reduced":"Standard",u?"active":"muted")}function I(u){let j=u.detail,M;typeof j?.connected=="boolean"?j.connected?M=yt(j.padId):M=vt:M=mt(),ue(k,M.label,M.variant,M.title)}function b(u){ue(h,u?"Persistent":"Session Only",u?"active":"warn")}function D(u){let j=u.detail,M=typeof j?.persistent=="boolean"?j.persistent:ye();b(M)}function P(){S&&(S.textContent=bt(p()))}function X(){C||!l.isConnected||(C=!0,g&&(g.hidden=!0,g.removeAttribute("data-focusable")),A&&(A.hidden=!1),m?.setAttribute("data-focusable",""),B?.setAttribute("data-focusable",""),H(f,{onBack:()=>fe({playSound:!1,focusTrigger:!0})}),Te(m,{playSound:!1}))}function fe({playSound:u=!1,focusTrigger:j=!1}={}){!C||!l.isConnected||(C=!1,u&&U(),A&&(A.hidden=!0),m?.removeAttribute("data-focusable"),B?.removeAttribute("data-focusable"),g&&(g.hidden=!1,g.setAttribute("data-focusable","")),H(f),j&&Te(g,{playSound:!1}))}return d?.addEventListener("click",()=>{let u=!p().audioEnabled;J(u),globalThis.dispatchEvent(new CustomEvent("portfolio:audio-changed",{detail:{enabled:u}})),u&&(_(),x(),W())}),g?.addEventListener("click",()=>{x(),X()}),m?.addEventListener("click",()=>{fe({playSound:!0,focusTrigger:!0})}),B?.addEventListener("click",()=>{let u=De();Ie(),fe({playSound:!1,focusTrigger:!0}),b(u),P(),globalThis.dispatchEvent(new CustomEvent("portfolio:audio-changed",{detail:{enabled:!1}})),xe({eyebrow:"System Reset",title:"Visitor Progress Cleared",message:u?"Local save data has been restored to defaults.":"Session progress cleared (local storage unavailable).",icon:"\u{1F9F9}"})}),globalThis.addEventListener("portfolio:storage-changed",D),globalThis.addEventListener("portfolio:audio-changed",O),globalThis.addEventListener("portfolio:badge-unlocked",P),globalThis.addEventListener("portfolio:gamepad-changed",I),E?.addEventListener?.("change",$),()=>{globalThis.removeEventListener("portfolio:storage-changed",D),globalThis.removeEventListener("portfolio:audio-changed",O),globalThis.removeEventListener("portfolio:badge-unlocked",P),globalThis.removeEventListener("portfolio:gamepad-changed",I),E?.removeEventListener?.("change",$)}}return{html:o,onMount:i}}function je(e){let t=document.getElementById(e);if(!t)throw new Error(`Missing required mount element "#${e}".`);return t}var Vt=je("hud"),N=je("app-view"),Kt=je("legend"),Wt=globalThis.matchMedia("(prefers-reduced-motion: reduce)");function Yt(){return Wt.matches}function Et(){return new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}function Xt(e,t=""){let s=document.getElementById("hud-gamepad");s&&(e?(s.textContent="\u{1F3AE} Connected",s.title=t?`Controller: ${t}`:"Controller connected",s.setAttribute("aria-label","Gamepad connected")):(s.textContent="\u{1F3AE} Off",s.title="No controller connected",s.setAttribute("aria-label","Gamepad disconnected")))}function Qt(){let{audioEnabled:e}=p();Vt.innerHTML=`
    <div class="hud-brand">
      <button type="button" class="hud-btn" id="hud-home-btn" aria-label="Return to Home Launcher">
        PORTFOLIO OS
      </button>
    </div>
    <div class="hud-status">
      <span id="hud-gamepad" title="No controller connected" aria-label="Gamepad disconnected">
        \u{1F3AE} Off
      </span>
      <button type="button" class="hud-btn" id="hud-audio-btn" aria-pressed="${e}">
        ${e?"\u{1F50A} SFX: ON":"\u{1F507} SFX: OFF"}
      </button>
      <time id="hud-clock">${Et()}</time>
    </div>
  `,document.getElementById("hud-home-btn")?.addEventListener("click",()=>{globalThis.location.hash&&globalThis.location.hash!=="#/"&&(U(),Q("/"))});let t=document.getElementById("hud-audio-btn");if(t){let n=()=>{let a=!!p().audioEnabled;t.setAttribute("aria-pressed",String(a)),t.textContent=a?"\u{1F50A} SFX: ON":"\u{1F507} SFX: OFF"};t.addEventListener("click",()=>{let a=!p().audioEnabled;J(a),globalThis.dispatchEvent(new CustomEvent("portfolio:audio-changed",{detail:{enabled:a}})),a&&(_(),x(),W())}),globalThis.addEventListener("portfolio:audio-changed",n)}let s=document.getElementById("hud-clock");s&&globalThis.setInterval(()=>{s.textContent=Et()},15e3)}function Zt(){Kt.innerHTML=`
    <span class="legend-item"><kbd class="key-badge">Arrows / D-Pad</kbd> Move</span>
    <span class="legend-item"><kbd class="key-badge">Enter / A</kbd> Select</span>
    <span class="legend-item"><kbd class="key-badge">Esc / B</kbd> Back</span>
  `}var pe=null;function Jt(e,t=null){if(typeof pe=="function"&&(pe(),pe=null),N.classList.remove("screen-animate"),N.innerHTML=e,Yt()||(N.offsetWidth,N.classList.add("screen-animate")),typeof t=="function"){let s=N.firstElementChild||N,n=t(s);typeof n=="function"&&(pe=n)}H(N,{autoFocusFirst:!0})}function es(){Qt(),Zt(),Qe({onGamepadChange:(n,a)=>{Xt(n,a),globalThis.dispatchEvent(new CustomEvent("portfolio:gamepad-changed",{detail:{connected:n,padId:a}})),n&&pt()}}),globalThis.addEventListener("portfolio:tech-tree-complete",()=>{Y("tech-tree-complete")}),N.addEventListener("click",n=>{(n.target instanceof Element?n.target:null)?.closest('a[target="_blank"][href]')&&x()}),ut();let e=!0,t=0;async function s(n,a="select",o=null){let i=++t,l,f=null,d=!0;try{let c=await n;c&&typeof c=="object"&&"html"in c?(l=c.html,c.isNotFound&&(a="error",d=!1),typeof c.onMount=="function"&&(f=c.onMount)):l=c}catch(c){console.error("Failed to render route:",c),l=`
        <section>
          <h1>System Error</h1>
          <p>Could not load this screen.</p>
          <p><a href="#/" data-focusable>\u2190 Return to Launcher</a></p>
        </section>
      `,a="error",d=!1}i===t&&(e||(a==="error"?ze():a==="back"?U():x()),e=!1,Jt(l,f),d&&typeof o=="function"&&o())}Me({"/":()=>s(tt(),"back"),projectDetail:n=>s(st(n),"select",()=>{W()}),"/profile":()=>s(at(),"select",()=>{Y("profile")}),"/tech-tree":()=>s(rt()),"/visitor-badges":()=>s(gt()),"/settings":()=>s(St(),"select",()=>{Y("settings")}),"/contact":()=>s(`
        <section>
          <h1>Contact / Quest Hub</h1>
          <p><a href="#/" data-focusable>\u2190 Back to Launcher</a></p>
        </section>
        `,"select",()=>{Y("contact")}),notFound:n=>s(Le(n),"error")})}es();export{Yt as prefersReducedMotion};
//# sourceMappingURL=app.js.map
