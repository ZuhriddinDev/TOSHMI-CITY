// Ultra-fast AAA Car GLB Optimizer (64-bit Exact Tree Walk + Meter Normalization):
// - Walks original glTF hierarchy in exact 64-bit float matrices (NEVER calls flatten(), preserving tiny FBX wheel scales!)
// - Normalizes every car to real-world meters (X=0, Z=0, bottom Y=0, length along Z) BEFORE welding/simplifying
// - Preserves all 4 wheels cleanly in Wheel_FL / Wheel_FR / Wheel_RL / Wheel_RR groups
// - Simplifies 1M-tri CAD models to crisp ~25k-50k triangles + merges shared materials (~12-28 draw calls!)
// - Compresses textures to 512px JPEG + KHR_mesh_quantization
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const { NodeIO } = require('@gltf-transform/core');
const { ALL_EXTENSIONS } = require('@gltf-transform/extensions');
const { dedup, prune, weld, simplify, join, quantize, textureCompress, getBounds, transformPrimitive } = require('@gltf-transform/functions');
const { MeshoptSimplifier } = require('meshoptimizer');

const CAR_DIR = path.join(__dirname, 'car');
const RAW_DIR = path.join(__dirname, '.car-raw');

const TARGET_LENS = {
  '2019_chevrolet_malibu_premier.glb': 4.92,
  '2020_bmw_m8.glb': 4.86,
  '2022_toyota_land_cruiser_300_vx.r.glb': 5.01,
  '2023_byd_han_dm-p.glb': 4.98,
  '2023_chevrolet_traverse_rs.glb': 5.18,
  '2025_mercedes-benz_g-class_amg_g_63.glb': 4.87,
  'cadillac_escalade_premium.glb': 5.38,
  'chevrolet_spark.glb': 3.74,
  'daewoo__gentra.glb': 4.52,
  'kia_optima_k5.glb': 4.90,
  'mersedes-benz_e55_w211.glb': 4.85,
  'nexia_2.glb': 4.48,
  'porsche_911_gt3_rs.glb': 4.57,
};

function mulMat4(a, b) {
  const out = new Array(16).fill(0);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + row] * b[col * 4 + k];
      out[col * 4 + row] = s;
    }
  }
  return out;
}

const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function countTris(root) {
  let t = 0, p = 0;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      p++;
      const idx = prim.getIndices(), pos = prim.getAttribute('POSITION');
      t += idx ? idx.getCount() / 3 : (pos ? pos.getCount() / 3 : 0);
    }
  }
  return { tris: Math.round(t), prims: p };
}

(async () => {
  await MeshoptSimplifier.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const files = fs.readdirSync(RAW_DIR).filter(f => f.endsWith('.glb'));

  let totalBefore = 0, totalAfter = 0;

  for (const f of files) {
    const rawPath = path.join(RAW_DIR, f);
    const outPath = path.join(CAR_DIR, f);
    const beforeBytes = fs.statSync(rawPath).size;
    totalBefore += beforeBytes;

    const doc = await io.read(rawPath);
    const root = doc.getRoot();
    const scene = root.listScenes()[0];
    const { tris: totalTris } = countTris(root);

    const wheelRegex = /wheel|tire|tyre|rim|ballon|koles|roue|rad/i;
    const badWheelRegex = /steer|door|mirror|body|caliper|brake|support|arch|well|spare|interior/i;

    // Collect every mesh node by exact 64-bit matrix multiplication (NO flatten()!)
    const collected = [];
    function walk(node, parentMat, ancestorWheel, ancestorBad) {
      const nm = node.getName() || '';
      const bad = ancestorBad || badWheelRegex.test(nm);
      const isWh = !bad && (ancestorWheel || wheelRegex.test(nm));
      const worldMat = mulMat4(parentMat, node.getMatrix());
      if (node.getMesh()) {
        collected.push({ node, worldMat, wheel: isWh });
      }
      for (const ch of node.listChildren()) walk(ch, worldMat, isWh, bad);
    }
    for (const top of scene.listChildren()) walk(top, IDENT, false, false);

    // Exact scene bounds from original hierarchy
    const carBounds = getBounds(scene);
    const sizeX = carBounds.max[0] - carBounds.min[0];
    const sizeZ = carBounds.max[2] - carBounds.min[2];
    const cx = (carBounds.min[0] + carBounds.max[0]) / 2;
    const cy = carBounds.min[1];
    const cz = (carBounds.min[2] + carBounds.max[2]) / 2;
    const alongX = sizeX > sizeZ * 1.05;
    const maxHoriz = Math.max(sizeX, sizeZ, 1e-9);
    const targetLen = TARGET_LENS[f] || 4.85;
    const s = targetLen / maxHoriz;

    const Tmat = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -cx, -cy, -cz, 1];
    const Rmat = alongX ? [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1] : IDENT;
    const Smat = [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1];
    const normMat = mulMat4(Smat, mulMat4(Rmat, Tmat));

    // Create fresh clean root groups
    const oldTops = scene.listChildren();
    const bodyGroup = doc.createNode('CarBody');
    const wheelGroups = {
      Wheel_FL: doc.createNode('Wheel_FL'),
      Wheel_FR: doc.createNode('Wheel_FR'),
      Wheel_RL: doc.createNode('Wheel_RL'),
      Wheel_RR: doc.createNode('Wheel_RR'),
    };
    scene.addChild(bodyGroup);
    Object.values(wheelGroups).forEach(wg => scene.addChild(wg));

    for (const { node, worldMat, wheel } of collected) {
      const m = node.getMesh();
      if (!m) continue;
      const finalMat = mulMat4(normMat, worldMat);

      const newMesh = doc.createMesh();
      let mnX = 1e9, mxX = -1e9, mnY = 1e9, mxY = -1e9, mnZ = 1e9, mxZ = -1e9;
      for (const p of m.listPrimitives()) {
        const cp = p.clone();
        for (const sem of cp.listSemantics()) {
          if (!['POSITION', 'NORMAL', 'TEXCOORD_0'].includes(sem)) cp.setAttribute(sem, null);
        }
        transformPrimitive(cp, finalMat);
        const posAttr = cp.getAttribute('POSITION');
        if (posAttr) {
          const v = [0, 0, 0];
          for (let i = 0; i < posAttr.getCount(); i++) {
            posAttr.getElement(i, v);
            if (v[0] < mnX) mnX = v[0]; if (v[0] > mxX) mxX = v[0];
            if (v[1] < mnY) mnY = v[1]; if (v[1] > mxY) mxY = v[1];
            if (v[2] < mnZ) mnZ = v[2]; if (v[2] > mxZ) mxZ = v[2];
          }
        }
        newMesh.addPrimitive(cp);
      }

      const midX = (mnX + mxX) / 2, midY = (mnY + mxY) / 2, midZ = (mnZ + mxZ) / 2;
      const bw = mxX - mnX, bh = mxY - mnY, bd = mxZ - mnZ;
      const isCornerWheel = wheel && midY < 0.72 && Math.abs(midX) > 0.35 && Math.abs(midZ) > 0.65 && bw < 0.75 && bh < 1.05 && bd < 1.05;

      let targetGroup = bodyGroup;
      if (isCornerWheel) {
        targetGroup = wheelGroups['Wheel_' + (midZ >= 0 ? 'F' : 'R') + (midX >= 0 ? 'L' : 'R')];
      }
      const bakedNode = doc.createNode('').setMesh(newMesh);
      targetGroup.addChild(bakedNode);
    }

    // Remove old hierarchy
    for (const t of oldTops) t.dispose();
    await doc.transform(prune());

    const targetTris = 26000;
    const ratio = totalTris > targetTris ? Math.max(0.03, targetTris / totalTris) : 1.0;

    await doc.transform(
      dedup(),
      join({ keepNamed: true }),
      weld({ tolerance: 0.0005 }),
      simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.012 })
    );

    // Second pass for ultra-dense CAD models (e.g. Traverse / E55 / Escalade) so every car stays fast & light!
    let midStats = countTris(root);
    if (midStats.tris > 65000) {
      await doc.transform(
        weld({ tolerance: 0.002 }),
        simplify({ simplifier: MeshoptSimplifier, ratio: Math.max(0.15, 42000 / midStats.tris), error: 0.08 })
      );
    }

    await doc.transform(
      textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [512, 512], quality: 80 }),
      quantize(),
      prune()
    );

    await io.write(outPath, doc);
    const afterBytes = fs.statSync(outPath).size;
    totalAfter += afterBytes;

    const endStats = countTris(root);
    const wCount = ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR'].filter(nm => root.listNodes().some(n => n.getName() === nm && n.listChildren().length > 0)).length;
    console.log(
      f.padEnd(40),
      (beforeBytes / 1e6).toFixed(1) + 'MB -> ' + (afterBytes / 1e6).toFixed(2) + 'MB',
      '| tris:', Math.round(totalTris) + ' -> ' + endStats.tris,
      '| dc:', endStats.prims,
      '| wheels:', wCount + '/4'
    );
  }
  console.log('TOTAL:', (totalBefore / 1e6).toFixed(1) + 'MB -> ' + (totalAfter / 1e6).toFixed(1) + 'MB');
})().catch(e => { console.error(e); process.exit(1); });
