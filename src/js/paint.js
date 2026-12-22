// The painter: one small WebGL program for the room, one for the balls. No libraries.
(function () {
  'use strict';
  var HEAD = '#version 300 es\nprecision highp float;\n';
  var RGB = [
    'vec3 rgb(vec3 c){',
    '  float l=c.x+.3963377774*c.y+.2158037573*c.z, m=c.x-.1055613458*c.y-.0638541728*c.z, s=c.x-.0894841775*c.y-1.2914855480*c.z;',
    '  l=l*l*l; m=m*m*m; s=s*s*s;',
    '  vec3 r=clamp(vec3(4.0767416621*l-3.3077115913*m+.2309699292*s, -1.2684380046*l+2.6097574011*m-.3413193965*s, -.0041960863*l-.7034186147*m+1.7076147010*s),0.,1.);',
    '  return mix(12.92*r, 1.055*pow(r,vec3(1./2.4))-.055, step(.0031308,r));',
    '}',
    'float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }',
    'vec3 dither(vec2 p){ return vec3(hash(p)-hash(p+71.3))/255.; }'
  ].join('\n');

  // The light around a ball has the colour of the side it comes from: twelve colours, once round the rim.
  var RIM = 'uniform vec3 uRim[12]; vec3 rim(vec2 g){ float a=(atan(g.y,g.x+1e-5)/6.28318531+1.)*12.; int i=int(a); return mix(uRim[i%12],uRim[(i+1)%12],smoothstep(0.,1.,fract(a))); }';

  // ---------- The room ----------
  var ROOM_V = HEAD + 'in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }';
  var ROOM_F = HEAD + [
    'out vec4 o; uniform vec2 uRes; uniform float uFloor, uSoft, uDark, uT;',
    'uniform vec3 uTop[9], uWall[9], uLow[9]; uniform vec4 uGlow;', RIM, RGB,
    'void main(){',
    '  vec2 p=vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y), q=p/uRes;',
    '  float y=p.y/uRes.y, f=smoothstep(uFloor-uSoft, uFloor+uSoft*1.4, y);',
    // the day from top to bottom. Where one feeling turns into the next, the edge drifts slowly, like the colours in the ball
    '  float s=clamp(y+.050*(q.x-.5)+.026*sin(q.x*2.6+uT*.13)+.016*sin(q.x*4.9-uT*.09),0.,1.)*8.; int i=int(min(s,7.)); float k=s-float(i);',
    '  vec3 c=mix(mix(uTop[i],uTop[i+1],k),mix(uWall[i],uWall[i+1],k),smoothstep(0.,uFloor,y));',
    '  c=mix(c,mix(uLow[i],uLow[i+1],k),f*.62+.38*smoothstep(uFloor,1.05,y)*f);',
    // light that the ball throws on the wall behind it
    '  vec2 g=(p-uGlow.xy)/max(uGlow.z,1.); float gl=exp(-dot(g,g)*.9)*uGlow.w; c=mix(c,vec3(.97-.46*uDark,rim(g).yz*(.4+.6*uDark)),gl);',
    '  o=vec4(rgb(c)+dither(gl_FragCoord.xy),1.);',
    '}'
  ].join('\n');

  // ---------- The balls ----------
  var BALL_V = HEAD + 'in vec2 a; uniform vec2 uRes; uniform vec4 uPos; out vec2 v; void main(){ v=a*uPos.w; vec2 c=(uPos.xy+v*uPos.z)/uRes*2.-1.; gl_Position=vec4(c.x,-c.y,0.,1.); }';
  var ballF = function (small) {
    return HEAD + (small ? '#define SMALL\n' : '') + [
      'in vec2 v; out vec4 o; uniform vec4 uPos;',
      'uniform float uT, uSeed, uDark, uAlpha, uRoll, uMix, uGlowA, uPearl;',
      'uniform vec4 uC[24], uD[24], uM[8]; uniform ivec2 uN; uniform vec2 uTense, uEnergy; uniform vec3 uRoom, uSq; uniform vec2 uLean;',
      'uniform vec4 uDrop; uniform vec3 uDropC[3]; uniform float uFlat;', RIM, RGB,
      // Colours stay light, strength and hue until the end. Two of them are blended around the circle, by way of rose, violet and blue, so they never meet in the grey middle.
      'float turn(float h){ return h>2.27?h-6.28319:h; }',
      'vec3 lch(vec3 c){ return vec3(c.x,length(c.yz),turn(atan(c.z,c.y))); }',
      'vec3 blend(vec3 a, vec3 b, float k){ float x=(1.-k)*a.y+1e-5, y=k*b.y+1e-5; return vec3(mix(a.xy,b.xy,k),(a.z*x+b.z*y)/(x+y)); }',
      // The colours inside. They drift, and moods move around each other without turning into one.
      'vec3 inside(vec3 n, int k, float tense){',
      '  float a=uT*(.10+.16*tense)+uSeed+uRoll, c=cos(a), s=sin(a);',
      '  vec3 q=vec3(c*n.x+s*n.y, -s*n.x+c*n.y, n.z);',
      '  q+=.22*sin(2.1*q.yzx+vec3(uT*.31,uT*.27,-uT*.23)+uSeed);',
      '#ifndef SMALL',
      '  q+=.10*sin(4.3*q.zxy+vec3(-uT*.21,uT*.33,uT*.19)+uSeed*1.7);',
      '#endif',
      '  q=normalize(q); float ws=0., L=0., C=0., H=0., H2=0.; int n0=k==0?uN.x:uN.y;',
      '  for(int m=0;m<4;m++){ if(m>=n0) break; vec3 c3=vec3(0.); float s3=0.;',
      '    for(int j=0;j<3;j++){ int i=k*12+m*3+j; float w=exp(3.1*dot(q,uD[i].xyz)); c3+=uC[i].xyz*w; s3+=w; }',
      '    c3/=s3; vec4 M=uM[k*4+m]; float w=M.w*exp(4.2*dot(q,M.xyz)), h=turn(atan(c3.z,c3.y)); ws+=w; L+=w*c3.x; C+=w*length(c3.yz); H+=w*h; H2+=w*h*h; }',
      // Where two moods far apart meet, the colour goes pale and light, like mother-of-pearl.
      '  L/=ws; C/=ws; H/=ws; float far=sqrt(max(H2/ws-H*H,0.)); C*=mix(1.,0.55,smoothstep(1.3,2.2,far)); L+=0.22*smoothstep(.9,2.2,far)*(1.-L)*(1.-uFlat); return vec3(L,C,H);',
      '}',
      'void main(){',
      '  float R0=uPos.z, th=atan(v.y,v.x), tense=mix(uTense.x,uTense.y,uMix), energy=mix(uEnergy.x,uEnergy.y,uMix);',
      '  vec2 dir=uSq.xy; float along=dot(v,dir); vec2 p=dir*along/(1.+uSq.z)+(v-along*dir)*(1.+uSq.z*.55);',
      '#ifdef SMALL',
      '  float R=1.;',
      '#else',
      '  float R=1.+.005*sin(2.*th+uSeed+uT*.55)+.003*sin(3.*th+uSeed*1.7-uT*.41)+tense*(.0022*sin(4.*th+uSeed*2.3+uT*3.1)+.0014*sin(7.*th-uT*4.3));',
      '#endif',
      '  float r=length(p), rr=-1.; vec2 g; float aa=1.25/R0, drop=0., d=r-R;',
      '#ifndef SMALL',
      // While a moment sinks in, the two balls and the bridge between them are one real surface: its height is found step by step, and the light follows it.
      '  if(uDrop.z>0.){ vec2 e=v-uDrop.xy; float k=uDrop.w, pp=dot(p,p), ee=dot(e,e), l1=r, l2=sqrt(ee), d1=d, d2=l2-uDrop.z, h=clamp(.5+.5*(d2-d1)/k,0.,1.);',
      '    d=mix(d2,d1,h)-k*h*(1.-h); float u=max(max(R*R-pp,uDrop.z*uDrop.z-ee),0.);',
      '    for(int i=0;i<4;i++){ l1=sqrt(pp+u)+1e-4; l2=sqrt(ee+u)+1e-4; d1=l1-R; d2=l2-uDrop.z; h=clamp(.5+.5*(d2-d1)/k,0.,1.); if(d<0.&&i<3) u=max(u-(mix(d2,d1,h)-k*h*(1.-h))*2./mix(1./l2,1./l1,h),0.); }',
      '    float up=sqrt(u)+1e-3; vec3 nn=normalize(mix(vec3(e,up)/l2,vec3(p,up)/l1,h)); rr=min(length(nn.xy),1.); g=nn.xy/max(rr,1e-4); drop=1.-h; } else',
      '#endif',
      '  g=p/max(r,1e-4);',
      '  if(rr<0.) rr=clamp(1.+d/R,0.,1.); float body=1.-smoothstep(-aa,aa,d);',
      '  vec4 outc=vec4(0.);',
      '#ifndef SMALL',
      '  if(uGlowA>0.){ float gl=uGlowA*(.05+.15*energy)*exp(-max(d,0.)*(4.6-1.2*energy))*smoothstep(1.95,1.25,length(v)); vec3 e=rim(v); outc=vec4(rgb(vec3(min(e.x+.06,.9),e.yz*1.1))*gl,gl); }',
      '#endif',
      '  if(body>0.){',
      '    float q0=min(rr,.9995), z=sqrt(1.-q0*q0), f=1.-z; vec2 q=g*q0; vec3 n=vec3(q,z);',
      '#ifdef SMALL',
      '    vec3 c=inside(normalize(vec3(q*.92,z+.08)),0,0.);',
      '#else',
      '    vec3 s1=normalize(vec3(q*.90+uLean*.35*z,z+.10)), s2=normalize(vec3(q.y,-q.x,z)*vec3(.55,.55,1.)+vec3(-uLean*.2,.25));',
      '    vec3 c=inside(s1,0,uTense.x), deep=inside(s2,0,uTense.x);',
      '    if(uMix>0.){ c=blend(c,inside(s1,1,uTense.y),uMix); deep=blend(deep,inside(s2,1,uTense.y),uMix); }',
      '    deep.x+=.05; c=blend(c,deep,.30*z);',
      '    if(drop>0.){ vec3 dc=mix(uDropC[0],uDropC[1],smoothstep(-.7,.9,n.x-n.y*.4)); dc=mix(dc,uDropC[2],smoothstep(.1,1.,n.y+n.x*.3)); c=blend(c,lch(dc),smoothstep(.15,.85,drop)); }',
      '#endif',
      '    c=vec3(c.x,c.y*cos(c.z),c.y*sin(c.z)); vec3 bare=c;',
      '    float pr=uPearl; vec3 L=normalize(vec3(-.46,-.70,.55)); float dl=dot(n,L), wrap=smoothstep(0.,1.,clamp((dl+.62)/1.62,0.,1.));',
      '    c.x=c.x*mix(.66,1.04,wrap)+.030*wrap; c.yz*=mix(mix(1.12,1.4,pr),1.,wrap); c.y+=.42*max(c.z,0.)*(1.-wrap);',
      // light that has travelled through comes out softly on the far side
      '    float thru=smoothstep(.30,1.,dot(n,normalize(vec3(.40,.74,.42))))*pow(f,1.1); c.x+=.10*thru*(1.05-c.x); c.yz*=1.+.12*thru;',
      '    float up=smoothstep(.35,1.,n.y)*pow(f,1.7); c=mix(c,vec3(uRoom.x*.94,uRoom.yz*1.4),.24*up*(1.-uDark));',
      '    float arc=pow(f,3.2)*smoothstep(.10,.95,dot(g,vec2(-.55,-.83))); c.x=mix(c.x,.98,.26*arc); c.yz*=1.-.25*arc;',
      // satin: one broad, soft light, always in the same place on the ball
      '    vec2 h=(q-vec2(-.30,-.44))*mat2(.86,.5,-.5,.86); float hi=.30*exp(-(h.x*h.x/.26+h.y*h.y/.13));',
      '    hi*=.80+.25*energy; c.x=mix(c.x,.99,hi); c.yz*=1.-.62*hi;',
      '#ifdef SMALL',
      '    c=mix(c,bare,uFlat);',
      '#endif',
      '    outc=outc*(1.-body)+vec4(rgb(c)*body,body);',
      '  }',
      '  outc.rgb+=dither(gl_FragCoord.xy)*outc.a; o=outc*uAlpha;',
      '}'
    ].join('\n');
  };
  // Soft shadows, drawn before the balls. mode 0: on the floor, with colour falling through the ball. mode 1: a soft shade behind it.
  var SHADE_F = HEAD + [
    'in vec2 v; out vec4 o; uniform vec3 uCol, uLitC; uniform vec4 uS;', RGB,
    'void main(){ float a=exp(-(v.x*v.x*uS.x+v.y*v.y*uS.y))*uS.z, b=uS.w*exp(-(v.x*v.x*uS.x*3.2+v.y*v.y*uS.y*3.4));',
    '  vec4 c=vec4(rgb(uCol)*a,a); c=c*(1.-b)+vec4(rgb(uLitC)*b,b); c.rgb+=dither(gl_FragCoord.xy)*c.a; o=c; }'
  ].join('\n');

  function Painter(canvas) {
    var gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'default' });
    this.canvas = canvas; this.gl = gl; this.ok = false; this.dpr = 1;
    if (!gl) return;
    try { this.init(); this.ok = true; } catch (e) { this.why = String(e && e.message); }
  }
  // Builds everything on the graphics card. Runs again if the phone took the card away in the meantime.
  Painter.prototype.init = function () {
    var gl = this.gl;
    this.room = this.program(ROOM_V, ROOM_F); this.big = this.program(BALL_V, ballF(false)); this.small = this.program(BALL_V, ballF(true)); this.shade = this.program(BALL_V, SHADE_F);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.now = null;
  };
  Painter.prototype.program = function (vs, fs) {
    var gl = this.gl, mk = function (t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    var p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var name = gl.getActiveUniform(p, i).name; u[name.replace('[0]', '')] = gl.getUniformLocation(p, name); }
    return { p: p, u: u, look: null };
  };
  Painter.prototype.size = function (w, h, dpr) {
    var W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    this.w = w; this.h = h; this.dpr = dpr; this.W = W; this.H = H;
  };
  Painter.prototype.begin = function (st) {
    var gl = this.gl; gl.viewport(0, 0, this.W, this.H); this.dark = st.dark; this.roomLab = st.room.wall; this.t = st.t;
    var P = this.room, u = P.u, R = st.room; gl.useProgram(P.p);
    gl.uniform2f(u.uRes, this.W, this.H); gl.uniform1f(u.uFloor, st.floor / this.h); gl.uniform1f(u.uSoft, st.soft || 0.09); gl.uniform1f(u.uDark, st.dark);
    gl.uniform3fv(u.uTop, R.tops); gl.uniform3fv(u.uWall, R.walls); gl.uniform3fv(u.uLow, R.floors); gl.uniform1f(u.uT, st.t);
    var g = st.glow || { x: 0, y: 0, r: 1, a: 0 }, k = this.dpr; gl.uniform4f(u.uGlow, g.x * k, g.y * k, g.r * k, g.a); if (g.a > 0) gl.uniform3fv(u.uRim, this.rim(g.ball));
    gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
    this.big.look = this.small.look = null; this.now = P;
  };
  Painter.prototype.use = function (P) { if (this.now !== P) { this.gl.useProgram(P.p); this.now = P; } return P.u; };
  // A shadow on the floor below a ball. up = how high the ball floats, in ball sizes.
  Painter.prototype.floorShade = function (x, floor, r, mean, up, a) {
    var gl = this.gl, k = this.dpr, u = this.use(this.shade), wide = 1 + Math.min(up, 5) * 0.16, fade = a / (1 + up * 0.55);
    gl.uniform2f(u.uRes, this.W, this.H); gl.uniform4f(u.uPos, x * k, floor * k, r * k, 2.4 * wide);
    var s = 1 / (0.62 * wide * wide), t = 1 / (0.045 * (1 + up * 0.8));
    gl.uniform4f(u.uS, s, t, (this.dark ? 0.42 : 0.34) * fade, (this.dark ? 0.16 : 0.26) * fade);
    gl.uniform3f(u.uCol, mean[0] * (this.dark ? 0.22 : 0.62), mean[1] * 0.62, mean[2] * 0.62); gl.uniform3f(u.uLitC, Math.min(mean[0] + 0.10, 0.92), mean[1] * 1.25, mean[2] * 1.25);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  // A soft shade behind a small ball, so a pile has depth.
  Painter.prototype.backShade = function (x, y, r, mean, a) {
    var gl = this.gl, k = this.dpr, u = this.use(this.shade);
    gl.uniform2f(u.uRes, this.W, this.H); gl.uniform4f(u.uPos, x * k, (y + r * 0.22) * k, r * k, 1.9); gl.uniform4f(u.uS, 1.15, 1.15, (this.dark ? 0.42 : 0.30) * a, 0);
    gl.uniform3f(u.uCol, mean[0] * (this.dark ? 0.22 : 0.62), mean[1] * 0.9, mean[2] * 0.9); gl.uniform3f(u.uLitC, 0, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  // The colours round the rim of a ball right now: the same sum as inside() above, so the light turns with the ball. y points down, as on the screen.
  Painter.prototype.rim = function (b) {
    var out = this.rims || (this.rims = new Float32Array(36)), sd = b.seed || 0, T = (b.still ? 0 : this.t) + sd * 7.3, X = Math.exp, turn = function (h) { return h > 2.27 ? h - 6.28319 : h; }, B = b.mix > 0 && b.to ? b.to : null;
    var side = function (L, x, y) {
      var a = T * (0.10 + 0.16 * L.tense) + sd + (b.roll || 0), c = Math.cos(a), s = Math.sin(a), q = [c * x + s * y, c * y - s * x, 0.31], w = [0.31, 0.27, -0.23], p = q.map(function (v, i) { return v + 0.22 * Math.sin(2.1 * q[(i + 1) % 3] + T * w[i] + sd); }), l = Math.hypot(p[0], p[1], p[2]), dot = function (A, i) { return (p[0] * A[i] + p[1] * A[i + 1] + p[2] * A[i + 2]) / l; }, W = 0, r = [0, 0, 0], hh = 0;
      for (var m = 0; m < L.n; m++) { var t = [0, 0, 0], n = 0; for (var j = 0; j < 3; j++) { var i = (m * 3 + j) * 4, e = X(3.1 * dot(L.D, i)); n += e; t[0] += e * L.C[i]; t[1] += e * L.C[i + 1]; t[2] += e * L.C[i + 2]; } var g = L.M[m * 4 + 3] * X(4.2 * dot(L.M, m * 4)), h = turn(Math.atan2(t[2], t[1])); W += g; r[0] += g * t[0] / n; r[1] += g * Math.hypot(t[1], t[2]) / n; r[2] += g * h; hh += g * h * h; }
      r = r.map(function (v) { return v / W; }); var far = Math.max(0, Math.min(1, (Math.sqrt(Math.max(0, hh / W - r[2] * r[2])) - 1.3) / 0.9)); r[1] *= 1 - 0.45 * far; return r;
    };
    for (var i = 0, all = []; i < 12; i++) {
      var x = Math.cos(i * Math.PI / 6), y = Math.sin(i * Math.PI / 6), a = side(b.look, x, y); if (B) { var c = side(B, x, y), k = b.mix, u = (1 - k) * a[1] + 1e-5, v = k * c[1] + 1e-5; a = [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, (a[2] * u + c[2] * v) / (u + v)]; }
      all.push(a);
    }
    // A wall is lit by half the ball at once, so one colour goes over into the next without an edge.
    for (i = 0; i < 12; i++) { var s = [0, 0, 0], n = 0, nc = 0; for (var j = 0; j < 12; j++) { var g = Math.pow(0.5 + 0.5 * Math.cos((i - j) * Math.PI / 6), 2), e = g * (all[j][1] + 1e-5); n += g; nc += e; s[0] += g * all[j][0]; s[1] += g * all[j][1]; s[2] += e * all[j][2]; } out[i * 3] = s[0] / n; out[i * 3 + 1] = s[1] / n * Math.cos(s[2] / nc); out[i * 3 + 2] = s[1] / n * Math.sin(s[2] / nc); }
    return out;
  };
  // b: {x, y, r, look, to, mix, seed, roll, alpha, squash:[dx,dy,s], lean:[x,y], drop:{x,y,r,k,look}, still}
  Painter.prototype.ball = function (b, small) {
    var gl = this.gl, k = this.dpr, P = small ? this.small : this.big, u = this.use(P), A = b.look, B = b.mix > 0 && b.to ? b.to : null, dr = b.drop;
    if (!P.look) { gl.uniform2f(u.uRes, this.W, this.H); gl.uniform1f(u.uDark, this.dark); gl.uniform3fv(u.uRoom, this.roomLab); }
    if (P.look !== A || P.to !== B) {
      P.look = A; P.to = B;
      var C = P.bC || (P.bC = new Float32Array(96)), D = P.bD || (P.bD = new Float32Array(96)), M = P.bM || (P.bM = new Float32Array(32));
      C.set(A.C); D.set(A.D); M.set(A.M); if (B) { C.set(B.C, 48); D.set(B.D, 48); M.set(B.M, 16); }
      gl.uniform4fv(u.uC, C); gl.uniform4fv(u.uD, D); gl.uniform4fv(u.uM, M); gl.uniform2i(u.uN, A.n, B ? B.n : 1);
      gl.uniform2f(u.uTense, A.tense, B ? B.tense : A.tense); gl.uniform2f(u.uEnergy, A.energy, B ? B.energy : A.energy);
    }
    var mx = B ? b.mix : 0, sq = b.squash || [1, 0, 0], ln = b.lean || [0, 0], pad = small ? 1.06 : (this.dark ? 1.95 : 1.25);
    if (dr) pad = Math.max(pad, Math.sqrt(dr.x * dr.x + dr.y * dr.y) + dr.r + 0.15);
    gl.uniform4f(u.uPos, b.x * k, b.y * k, b.r * k, pad); gl.uniform1f(u.uT, (b.still ? 0 : this.t) + (b.seed || 0) * 7.3); gl.uniform1f(u.uSeed, b.seed || 0);
    gl.uniform1f(u.uRoll, b.roll || 0); gl.uniform1f(u.uAlpha, b.alpha == null ? 1 : b.alpha); gl.uniform1f(u.uPearl, B ? A.pearl + (B.pearl - A.pearl) * mx : A.pearl); gl.uniform3f(u.uSq, sq[0], sq[1], sq[2]);
    if (small) gl.uniform1f(u.uFlat, b.flat || 0); else {
      gl.uniform1f(u.uMix, mx); gl.uniform2f(u.uLean, ln[0], ln[1]); gl.uniform1f(u.uGlowA, this.dark * (1 - A.pearl * 0.6));
      if (this.dark > 0) gl.uniform3fv(u.uRim, this.rim(b));
      gl.uniform4f(u.uDrop, dr ? dr.x : 0, dr ? dr.y : 0, dr ? dr.r : 0, dr ? dr.k : 1);
      if (dr) { var c = dr.look.C; gl.uniform3fv(u.uDropC, [c[0], c[1], c[2], c[4], c[5], c[6], c[8], c[9], c[10]]); }
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  // ---------- Without a graphics card ----------
  // The same balls and the same room, drawn more simply. Nothing in the app depends on the difference.
  function FlatPainter(canvas) { this.canvas = canvas; this.x = canvas.getContext('2d'); this.ok = !!this.x; this.flat = true; this.dpr = 1; this.t = 0; this.dark = 0; }
  var css = function (c, a) { return window.Look.css(c, a); };
  FlatPainter.prototype.size = Painter.prototype.size;
  FlatPainter.prototype.begin = function (st) {
    var x = this.x, R = st.room, g = x.createLinearGradient(0, 0, 0, this.h), f = Math.max(0.05, Math.min(0.94, st.floor / this.h)); this.t = st.t; this.dark = st.dark;
    var sm = function (a, b, v) { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, mix = function (a, b, k) { return a.map(function (v, j) { return v + (b[j] - v) * k; }); };
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); for (var i = 0; i <= 24; i++) { var y = i / 24, j = Math.min(7, Math.floor(y * 8)), k = y * 8 - j, w = function (a) { return mix(a.slice(j * 3, j * 3 + 3), a.slice(j * 3 + 3, j * 3 + 6), k); }, d = sm(f - 0.09, f + 0.12, y); g.addColorStop(y, css(mix(mix(w(R.tops), w(R.walls), sm(0, f, y)), w(R.floors), d * 0.62 + 0.38 * sm(f, 1.05, y) * d))); } x.fillStyle = g; x.fillRect(0, 0, this.w, this.h);
  };
  var shade = function (x, cx, cy, rx, ry, c, a) { x.save(); x.translate(cx, cy); x.scale(1, ry / rx); var g = x.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, css(c, a)); g.addColorStop(0.5, css(c, a * 0.42)); g.addColorStop(1, css(c, 0)); x.fillStyle = g; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore(); };
  FlatPainter.prototype.floorShade = function (x, floor, r, mean, up, a) { var w = 1 + Math.min(up, 5) * 0.16; shade(this.x, x, floor, r * 1.5 * w, r * 0.36 * w, [mean[0] * 0.5, mean[1] * 0.6, mean[2] * 0.6], 0.42 * a / (1 + up * 0.55)); };
  FlatPainter.prototype.backShade = function (x, y, r, mean, a) { shade(this.x, x, y + r * 0.22, r * 1.5, r * 1.5, [mean[0] * 0.5, mean[1] * 0.8, mean[2] * 0.8], 0.34 * a); };
  FlatPainter.prototype.ball = function (b) { flatBall(this.x, b.x, b.y, b.r, b.mix > 0.5 && b.to ? b.to : b.look, (b.still ? 0 : this.t) * 0.1 + (b.seed || 0) + (b.roll || 0), b.alpha == null ? 1 : b.alpha); };
  function flatBall(x, cx, cy, r, L, turn, alpha, bare) {
    var g, i, k, c = Math.cos(turn), s = Math.sin(turn); x.save(); x.globalAlpha = alpha; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); x.fillStyle = css(L.mean); x.fillRect(cx - r, cy - r, r * 2, r * 2);
    for (k = 2; k >= 0; k--) for (i = 0; i < L.n; i++) { var o = (i * 3 + k) * 4, dx = L.D[o], dy = L.D[o + 1], px = cx + (c * dx - s * dy) * r * 0.72, py = cy + (s * dx + c * dy) * r * 0.72, R = r * (0.75 + 0.55 * L.M[i * 4 + 3]), lab = [L.C[o], L.C[o + 1], L.C[o + 2]]; g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, css(lab, 0.95)); g.addColorStop(0.45, css(lab, 0.6)); g.addColorStop(1, css(lab, 0)); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
    if (bare) { x.restore(); return; }
    g = x.createRadialGradient(cx - r * 0.36, cy - r * 0.5, r * 0.1, cx - r * 0.2, cy - r * 0.3, r * 1.55); g.addColorStop(0, 'rgb(255 255 255 / .34)'); g.addColorStop(0.34, 'rgb(255 255 255 / .06)'); g.addColorStop(0.6, 'rgb(30 16 48 / .05)'); g.addColorStop(1, 'rgb(30 16 48 / .5)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.restore();
  }
  FlatPainter.prototype.picture = function (look, px, bare) { var c = document.createElement('canvas'); c.width = c.height = px; flatBall(c.getContext('2d'), px / 2, px / 2, bare ? px / 2 + 1 : px / 2 - 1.5, look, 1.1, 1, bare); return c.toDataURL(); };

  window.Painter = Painter; window.FlatPainter = FlatPainter;
})();
