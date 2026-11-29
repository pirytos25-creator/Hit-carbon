/**
 * ML (m): rama mózgu filmu (public/models/brain_macro.glb z blender/gen_05_brain_macro_za.py) dla wpięć T1 (OBSZAR).
 * Skrypt budowy mapuje ramkę mózgu Z-Anatomy na ramkę pliku: GLB = s · (p − c_za) + c_plik (Blender, skala jednorodna).
 * W konwencji three (x, z, −y) to samo przekształcenie: rama ciała atlasu (tory flows3d) → układ modelu mózgu filmu.
 * Wartości z logu budowy: za_min (−0,0689; −0,0816; 1,5388), za_max (0,0689; 0,0991; 1,6996), skala 10,52;
 * ramka pliku (stara rama filmu) OLD_MIN/OLD_MAX w skrypcie. Przy przebudowie mózgu zaktualizować razem.
 */
import * as THREE from 'three';

const S = 10.52;
const C_ZA = new THREE.Vector3(0, 1.6192, -0.00875); // środek ramki mózgu Z-Anatomy (three)
const C_FILE = new THREE.Vector3(0.00115, -0.02535, -0.0115); // środek ramki pliku (three)

/** rama ciała (three, metry Z-Anatomy) → układ węzła głównego brain_macro.glb */
export const BRAIN_FILM_FRAME = new THREE.Matrix4()
  .makeTranslation(C_FILE.x, C_FILE.y, C_FILE.z)
  .multiply(new THREE.Matrix4().makeScale(S, S, S))
  .multiply(new THREE.Matrix4().makeTranslation(-C_ZA.x, -C_ZA.y, -C_ZA.z));

/**
 * Siatki struktur dla wtyczki OBSZAR z SCALONYCH regionów mózgu filmu: kora ruchowa (obie półkule w jednej siatce)
 * i móżdżek. Wtyczka prosi o ID struktur atlasu; każdą siatkę oddajemy raz (pod ID, które wtyczka bierze także na Low).
 */
export function brainRegionMeshes(root: THREE.Object3D): (meshId: string) => THREE.Mesh[] | null {
  let motor: THREE.Mesh | null = null, cereb: THREE.Mesh | null = null;
  root.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh) return;
    if (o.name === 'Motor_Cortex') motor = o as THREE.Mesh;
    if (o.name === 'Cerebellum') cereb = o as THREE.Mesh;
  });
  return (id) => {
    if (id === 'za:Precentral gyrus.l') return motor ? [motor] : [];
    if (id === 'za:Culmen') return cereb ? [cereb] : [];
    return [];
  };
}
