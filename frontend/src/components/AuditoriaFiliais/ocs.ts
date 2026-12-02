import { buscarDetalheOcTeste, buscarOcsTeste } from '@/components/Layout/sispetroTeste';

/* ─────────────────────────────────────────────────────────────────────────────
   PT07 - Conferência Posição OC: ordens de carregamento do Sispetro.
   A consulta está em scripts-dev/sispetro-ocs-pt07.ps1 (na integração, vira um coletor).
   ───────────────────────────────────────────────────────────────────────────── */

/** Tipos de OC sorteados no PT07 (OrdemCarregto.Tipo). */
export type TipoOc = 'T' | 'N';
export const TIPOS_OC: readonly TipoOc[] = ['T', 'N'];
export const ROTULO_TIPO_OC: Record<TipoOc, string> = { T: 'Descarga própria', N: 'Transf. entre depósitos' };

/** Posições usadas na conferência (cadastro dba.PosicaoOC). */
export const POSICAO_CARREGADO = '4';
export const POSICAO_CHEGOU = '5';

export interface OcSispetro {
  numeroOc: string;
  tipo: string;
  /** AAAA-MM-DDTHH:mm:ss */
  dataInclusao: string;
  dataConfirmacao: string;
  placa: string;
  depositoOrigem: string;
  depositoOrigemNome: string;
  depositoDestino: string;
  depositoDestinoNome: string;
  entidade: string;
  usuario: string;
}

export interface PosicaoLancada {
  codigo: string;
  descricao: string;
  /** Data informada (AAAA-MM-DDT00:00:00) e hora informada (HH:mm:ss). */
  data: string;
  hora: string;
  usuario: string;
  /** Quando a posição foi digitada no Sispetro. */
  digitadaEm: string;
}

export interface NotaDaOc {
  codEmpresa: string;
  numeroNf: string;
  serie: string;
  es: string;
  dataNf: string;
  /** Inclusão da nota no Sispetro (encerramento da OC). */
  incluidaEm: string;
  usuario: string;
  ligadaEm: string;
  ligadaPor: string;
  entidade: string;
}

export interface DetalheOc {
  oc: OcSispetro;
  posicoes: PosicaoLancada[];
  notas: NotaDaOc[];
  consultadoEm: string;
}

/** OCs de descarga própria (T) e transferência entre depósitos (N) da empresa, incluídas no período. */
export async function buscarOcs(codEmpresa: number, de: string, ate: string): Promise<OcSispetro[]> {
  return (await buscarOcsTeste(codEmpresa, de, ate)).ocs;
}

/** Posições e notas de uma OC, lidas na hora do Sispetro. */
export function buscarDetalheOc(codEmpresa: number, numeroOc: string): Promise<DetalheOc> {
  return buscarDetalheOcTeste(codEmpresa, numeroOc);
}

/* ── Leitura das datas ──────────────────────────────────────────────────── */

/** Data e hora informadas de uma posição, como um instante (AAAA-MM-DDTHH:mm:ss). */
export const momentoInformado = (p: PosicaoLancada) => `${p.data.slice(0, 10)}T${p.hora || '00:00:00'}`;

/** Diferença em minutos entre dois instantes AAAA-MM-DDTHH:mm:ss (b - a). */
export function minutosEntre(a: string, b: string): number | null {
  if (!a || !b) return null;
  const ta = new Date(a).getTime();
  const tb = new Date(b).getTime();
  return Number.isNaN(ta) || Number.isNaN(tb) ? null : Math.round((tb - ta) / 60000);
}

/** "2 h 15 min", "3 dias e 4 h", "agora" (só o tamanho; o sinal fica para quem chama). */
export function formatarDuracao(minutos: number): string {
  const m = Math.abs(minutos);
  if (m < 1) return 'menos de 1 min';
  if (m < 60) return `${m} min`;
  const horas = Math.floor(m / 60);
  const resto = m % 60;
  if (horas < 24) return resto ? `${horas} h ${resto} min` : `${horas} h`;
  const dias = Math.floor(horas / 24);
  const h = horas % 24;
  return `${dias} ${dias === 1 ? 'dia' : 'dias'}${h ? ` e ${h} h` : ''}`;
}

/** AAAA-MM-DDTHH:mm:ss -> DD/MM/AAAA HH:mm */
export function formatarDataHora(valor: string): string {
  if (!valor) return '-';
  const [d, h = ''] = valor.split('T');
  const [ano, mes, dia] = d.split('-');
  return `${dia}/${mes}/${ano}${h ? ` ${h.slice(0, 5)}` : ''}`;
}
