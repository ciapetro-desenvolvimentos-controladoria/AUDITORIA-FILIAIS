import type { PopulacaoVendas } from '@/components/AuditoriaFiliais/sispetro';
import type { DetalheOc, OcSispetro } from '@/components/AuditoriaFiliais/ocs';

async function getJson<T>(caminho: string): Promise<T> {
  const res = await fetch(caminho);
  const corpo = await res.json().catch(() => ({})) as T & { message?: string };
  if (!res.ok) throw new Error(corpo.message ?? `Erro ${res.status} ao consultar o Sispetro.`);
  return corpo;
}

/** OCs do PT07 (teste): rota do `npm run dev` que roda scripts-dev/sispetro-ocs-pt07.ps1. */
export function buscarOcsTeste(codEmpresa: number, de: string, ate: string) {
  return getJson<{ de: string; ate: string; ocs: OcSispetro[]; consultadoEm: string }>(
    `/sispetro-teste/pt07-ocs?${new URLSearchParams({ cod: String(codEmpresa), de, ate })}`);
}

/** Detalhe de uma OC do PT07 (teste). */
export function buscarDetalheOcTeste(codEmpresa: number, numeroOc: string) {
  return getJson<DetalheOc>(`/sispetro-teste/pt07-oc?${new URLSearchParams({ cod: String(codEmpresa), oc: numeroOc })}`);
}

/** Consulta de TESTE ao Sispetro: rota do `npm run dev` (vite.config.ts) que roda
 * scripts-dev/sispetro-populacao-pt03.ps1 neste servidor interno. Na Intranet,
 * vira um pedido para o coletor (fila). Este arquivo não vai para lá. */
export async function buscarPopulacaoVendasTeste(codEmpresa: number, de: string, ate: string): Promise<PopulacaoVendas> {
  const params = new URLSearchParams({ cod: String(codEmpresa), de, ate });
  const res = await fetch(`/sispetro-teste/pt03-populacao?${params}`);
  const corpo = await res.json().catch(() => ({})) as PopulacaoVendas & { message?: string };
  if (!res.ok) throw new Error(corpo.message ?? `Erro ${res.status} ao consultar o Sispetro.`);
  return corpo;
}
