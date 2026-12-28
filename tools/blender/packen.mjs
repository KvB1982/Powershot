// Powershot – packt die Vereinsanlage aus Blender kleiner zusammen (gleiche Ecken nur einmal, Zahlen mit weniger Stellen).
// Braucht @gltf-transform/core, /extensions und /functions in einem node_modules-Ordner daneben oder darüber.
// Aufruf: node packen.mjs <aus-blender.glb> <assets/vereinsanlage.glb>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, prune, dedup, quantize } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(process.argv[2]);
await doc.transform(prune(), dedup(), weld(), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8 }));
await io.write(process.argv[3], doc);
