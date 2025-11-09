import * as THREE from 'three';

export function createWheelGeometry(
  radius: number,
  width: number,
  segments: number,
) {
  const vertices: {
    pos: [number, number, number];
    norm: [number, number, number];
    uv: [number, number];
  }[] = [];

  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < segments; i++) {
      const offz = [-width / 2 + 0.25, width / 2 - 0.25, 0][j];
      const width2 = [0.5, 0.5, width - 0.5 * 2 + 0.1][j];
      const ins = j == 2 ? 0.3 : 0;
      const angle0 = ((i + ins) / segments) * Math.PI * 2;
      const angle = ((i + 1 - ins) / segments) * Math.PI * 2;
      vertices.push(
        {
          pos: [
            Math.sin(angle0) * radius,
            Math.cos(angle0) * radius,
            offz - width2 / 2,
          ],
          norm: [0, -1, 0],
          uv: [0, 0],
        },
        {
          pos: [
            Math.sin(angle0) * radius,
            Math.cos(angle0) * radius,
            offz + width2 / 2,
          ],
          norm: [0, -1, 0],
          uv: [0, 0],
        },
        {
          pos: [
            Math.sin(angle) * radius,
            Math.cos(angle) * radius,
            offz - width2 / 2,
          ],
          norm: [0, -1, 0],
          uv: [0, 0],
        },

        {
          pos: [
            Math.sin(angle) * radius,
            Math.cos(angle) * radius,
            offz + width2 / 2,
          ],
          norm: [0, -1, 0],
          uv: [0, 0],
        },
        {
          pos: [
            Math.sin(angle) * radius,
            Math.cos(angle) * radius,
            offz - width2 / 2,
          ],
          norm: [0, -1, 0],
          uv: [0, 0],
        },
        {
          pos: [
            Math.sin(angle0) * radius,
            Math.cos(angle0) * radius,
            offz + width2 / 2,
          ],
          norm: [0, -1, 0],
          uv: [0, 0],
        },
      );
    }
  }

  vertices.push({
    pos: [-width / 6, -radius, -width / 2],
    norm: [0, 0, 0],
    uv: [0, 0],
  });
  vertices.push({
    pos: [width / 6, -radius, -width / 2],
    norm: [0, 0, 0],
    uv: [0, 0],
  });
  vertices.push({
    pos: [width / 6, radius, -width / 2],
    norm: [0, 0, 0],
    uv: [0, 0],
  });
  vertices.push({
    pos: [-width / 6, radius, -width / 2],
    norm: [0, 0, 0],
    uv: [0, 0],
  });
  vertices.push({
    pos: [width / 6, radius, -width / 2],
    norm: [0, 0, 0],
    uv: [0, 0],
  });
  vertices.push({
    pos: [-width / 6, -radius, -width / 2],
    norm: [0, 0, 0],
    uv: [0, 0],
  });

  const positions = [];
  const normals = [];
  const uvs = [];
  for (const vertex of vertices) {
    positions.push(...vertex.pos);
    normals.push(...vertex.norm);
    uvs.push(...vertex.uv);
  }

  const geometry = new THREE.BufferGeometry();
  const positionNumComponents = 3;
  const normalNumComponents = 3;
  const uvNumComponents = 2;
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array(positions),
      positionNumComponents,
    ),
  );
  geometry.setAttribute(
    'normal',
    new THREE.BufferAttribute(new Float32Array(normals), normalNumComponents),
  );
  geometry.setAttribute(
    'uv',
    new THREE.BufferAttribute(new Float32Array(uvs), uvNumComponents),
  );

  geometry.computeVertexNormals();

  return geometry;
}
