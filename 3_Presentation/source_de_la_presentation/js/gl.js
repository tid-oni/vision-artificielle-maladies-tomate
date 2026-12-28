// Rosée : petites fonctions WebGL2, sans bibliothèque. Ici, les images sont déjà dans la page.
import { adresse, octets } from './images.js';

export function contexte(canvas, options = {}) {
  const gl = canvas.getContext('webgl2', {
    alpha: true, antialias: true, premultipliedAlpha: true,
    powerPreference: 'high-performance', ...options,
  });
  return gl;
}

export function programme(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, '#version 300 es\n' + source.trim());
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error('shader : ' + gl.getShaderInfoLog(s));
    }
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error('programme : ' + gl.getProgramInfoLog(p));
  }
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const nom = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, '');
    u[nom] = gl.getUniformLocation(p, nom);
  }
  return { p, u };
}

/** Une image, réduite au besoin à la largeur demandée. */
export async function image(url, largeur) {
  const nom = url.replace(/^.*\//, '').replace(/\.webp$/, ''); if (!adresse(nom)) throw new Error('image absente : ' + nom);
  return createImageBitmap(new Blob([octets(nom)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(largeur ? { resizeWidth: largeur, resizeQuality: 'high' } : {}) });
}

export function texture(gl, source, { miroir = false, mip = true } = {}) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
  const bord = miroir ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, bord);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, bord);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  return t;
}

// Matrices 4x4 rangées par colonnes, comme WebGL les attend.
export const M = {
  perspective(fovy, ratio, pres, loin) {
    const f = 1 / Math.tan(fovy / 2);
    return [f / ratio, 0, 0, 0, 0, f, 0, 0, 0, 0, (loin + pres) / (pres - loin), -1, 0, 0, (2 * loin * pres) / (pres - loin), 0];
  },
  fois(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) {
      for (let l = 0; l < 4; l++) {
        o[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3];
      }
    }
    return o;
  },
  pose({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, e = 1 }) {
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
    // R = Rz * Rx * Ry : la feuille tourne sur sa nervure, puis se penche, puis s'incline
    const r00 = cz * cy - sz * sx * sy, r01 = -sz * cx, r02 = cz * sy + sz * sx * cy;
    const r10 = sz * cy + cz * sx * sy, r11 = cz * cx, r12 = sz * sy - cz * sx * cy;
    const r20 = -cx * sy, r21 = sx, r22 = cx * cy;
    return [r00 * e, r10 * e, r20 * e, 0, r01 * e, r11 * e, r21 * e, 0, r02 * e, r12 * e, r22 * e, 0, x, y, z, 1];
  },
};
