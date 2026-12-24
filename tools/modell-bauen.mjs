// Entwicklungswerkzeug: baut aus einem umgewandelten Rocketbox-Modell die Dateien, die die App lädt.
//
// Vorarbeit (einmalig, nicht Teil der App):
//   1. FBX und Texturen aus https://github.com/microsoft/Microsoft-Rocketbox (MIT-Lizenz) holen.
//   2. FBX nach GLB umwandeln:  FBX2glTF -i Sports_Male_04.fbx -o roh --binary --pbr-metallic-roughness
//   3. Texturen als JPEG ablegen: <kürzel>_body_color.jpg, _body_normal.jpg, _body_mr.jpg, ebenso _head_…, ggf. <kürzel>_opacity.png
//   4. node tools/modell-bauen.mjs roh.glb <kürzel> <texturordner> models mann      (braucht @gltf-transform/core)
//
// Ergebnis: models/mann.json (Geometrie und Skelett, Binärdaten als Base64) und die Texturen als eigene Bilddateien.
// So bestehen die Modelle nur aus JSON und Bildern, also aus Dateitypen, die jede Plattform ausliefert.

import { NodeIO } from '@gltf-transform/core';
import { readFileSync, writeFileSync, mkdtempSync, copyFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [, , source, prefix, texDir, outDir, name] = process.argv;
const io = new NodeIO();
const doc = await io.read(source);
const tex = (file, mime) => doc.createTexture(file).setImage(readFileSync(join(texDir, file))).setMimeType(mime).setURI(`${name}-${file.replace(prefix + '_', '')}`);
for (const mat of doc.getRoot().listMaterials()) {
  const part = mat.getName().split('_')[1];
  if (part === 'opacity') {
    mat.setBaseColorTexture(tex(`${prefix}_opacity.png`, 'image/png')).setAlphaMode('BLEND').setDoubleSided(true)
      .setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(0.8);
    continue;
  }
  mat.setBaseColorTexture(tex(`${prefix}_${part}_color.jpg`, 'image/jpeg'))
    .setNormalTexture(tex(`${prefix}_${part}_normal.jpg`, 'image/jpeg'))
    .setMetallicRoughnessTexture(tex(`${prefix}_${part}_mr.jpg`, 'image/jpeg'))
    .setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(1).setAlphaMode('OPAQUE');
}
for (const mat of doc.getRoot().listMaterials()) mat.setEmissiveTexture(null).setOcclusionTexture(null);
// Platzhalter-Texturen des Umwandlers, die jetzt nichts mehr benutzt, entfernen.
for (const t of doc.getRoot().listTextures()) if (!t.listParents().some((p) => p.propertyType !== 'Root')) t.dispose();
doc.getRoot().listAnimations().forEach((a) => a.dispose());
doc.getRoot().listBuffers().forEach((b) => b.setURI(`${name}.bin`));

const tmp = mkdtempSync(join(tmpdir(), 'modell-'));
await io.write(join(tmp, `${name}.gltf`), doc);
const gltf = JSON.parse(readFileSync(join(tmp, `${name}.gltf`), 'utf8'));
const bin = readFileSync(join(tmp, `${name}.bin`));
delete gltf.buffers[0].uri;
writeFileSync(join(outDir, `${name}.json`), JSON.stringify({ gltf, bin: bin.toString('base64') }));
for (const f of readdirSync(tmp)) if (/\.(jpg|png)$/.test(f)) copyFileSync(join(tmp, f), join(outDir, f));
console.log(name, 'Geometrie', bin.length, 'Bytes;', readdirSync(tmp).filter((f) => /\.(jpg|png)$/.test(f)).join(', '));
