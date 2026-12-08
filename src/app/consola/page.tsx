import { exigirEquipo } from '@/lib/guardias';
import { estadoVivo } from '@/lib/estado';
import { INFO } from '@/lib/info';
import MissionControl from '@/components/MissionControl';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Visión de Control' };

export default async function Pagina() {
  // La guarda del layout no basta: Next pinta página y layout por separado, y la página salía en el cuerpo sin sesión.
  await exigirEquipo();
  return (
    <>
      <details className="info" style={{ marginBottom: 10 }}><summary>Qué es Visión de Control</summary><p><b>{INFO[''][0]}</b> {INFO[''][1]}</p></details>
      <MissionControl inicial={await estadoVivo()} />
    </>
  );
}
