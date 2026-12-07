import { estadoVivo } from '@/lib/estado';
import { INFO } from '@/lib/info';
import MissionControl from '@/components/MissionControl';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Visión de Control' };

export default async function Pagina() {
  return (
    <>
      <details className="info" style={{ marginBottom: 10 }}><summary>Qué es Visión de Control</summary><p><b>{INFO[''][0]}</b> {INFO[''][1]}</p></details>
      <MissionControl inicial={await estadoVivo()} />
    </>
  );
}
