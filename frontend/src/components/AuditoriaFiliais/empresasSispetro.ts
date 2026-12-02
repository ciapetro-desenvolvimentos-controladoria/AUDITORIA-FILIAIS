/* ─────────────────────────────────────────────────────────────────────────────
   Empresas do Sispetro: código, nome, município e razão social da lista passada
   pela Controladoria (02/12/2026), com o CNPJ do cadastro do Sispetro
   (dba.empresas.CGC), ligado pelo código.

   É o que liga a filial escolhida na auditoria (que vem do cadastro da Intranet,
   pelo CNPJ) ao código da empresa usado nas consultas do Sispetro e do módulo de
   Pedágios. Acertos e diferenças com a lista original:
   - 102 é MRP CIANORTE (a lista trazia "Mrp Uberaba"), como no Sispetro.
   - 98 a 101: a Ciap. Trading virou SEA TRADING (mesmo CNPJ 24.155.554), como no Sispetro.
   - 89, 90, 120 e 151 existem no Sispetro e não estão na lista (ficaram de fora).
   ───────────────────────────────────────────────────────────────────────────── */

export interface EmpresaSispetro {
  codigo: number;
  nome: string;
  municipio: string;
  razaoSocial: string;
  /** CNPJ com máscara (vazio quando o Sispetro não tem). */
  cnpj: string;
}

const CIAPETRO = 'CIAPETRO DISTRIBUIDORA DE COMBUSTIVEIS LTDA';

export const EMPRESAS_SISPETRO: EmpresaSispetro[] = [
  { codigo: 1, nome: 'CIANORTE', municipio: 'CIANORTE', razaoSocial: CIAPETRO, cnpj: '01.466.091/0001-18' },
  { codigo: 2, nome: 'ARAUCARIA', municipio: 'ARAUCARIA', razaoSocial: CIAPETRO, cnpj: '01.466.091/0004-60' },
  { codigo: 3, nome: 'PAULINIA', municipio: 'PAULINIA', razaoSocial: CIAPETRO, cnpj: '01.466.091/0005-41' },
  { codigo: 4, nome: 'Ciaport', municipio: 'Cianorte', razaoSocial: 'Ciaport - Cianorte Transporte Ltda', cnpj: '08.061.882/0001-07' },
  { codigo: 5, nome: 'Moinho De Trigo', municipio: 'Cianorte', razaoSocial: 'Moinho De Trigo Cianorte Ltda', cnpj: '76.639.301/0001-21' },
  { codigo: 6, nome: 'GUARULHOS', municipio: 'GUARULHOS', razaoSocial: CIAPETRO, cnpj: '01.466.091/0006-22' },
  { codigo: 7, nome: 'SAO JOSE', municipio: 'SAO JOSE DOS CAMPOS', razaoSocial: CIAPETRO, cnpj: '01.466.091/0007-03' },
  { codigo: 8, nome: 'UBERABA', municipio: 'UBERABA', razaoSocial: CIAPETRO, cnpj: '01.466.091/0008-94' },
  { codigo: 9, nome: 'VARZEA GRANDE', municipio: 'VARZEA GRANDE', razaoSocial: CIAPETRO, cnpj: '01.466.091/0009-75' },
  { codigo: 10, nome: 'SENADOR CANEDO', municipio: 'SENADOR CANEDO', razaoSocial: CIAPETRO, cnpj: '01.466.091/0010-09' },
  { codigo: 11, nome: 'ITAJAI', municipio: 'ITAJAI', razaoSocial: CIAPETRO, cnpj: '01.466.091/0011-90' },
  { codigo: 12, nome: 'UBERLANDIA', municipio: 'UBERLANDIA', razaoSocial: CIAPETRO, cnpj: '01.466.091/0012-70' },
  { codigo: 13, nome: 'BRASILIA', municipio: 'BRASILIA', razaoSocial: CIAPETRO, cnpj: '01.466.091/0013-51' },
  { codigo: 14, nome: 'PAULINIA II', municipio: 'PAULINIA', razaoSocial: CIAPETRO, cnpj: '01.466.091/0014-32' },
  { codigo: 15, nome: 'RIB PRETO', municipio: 'RIBEIRAO PRETO', razaoSocial: CIAPETRO, cnpj: '01.466.091/0015-13' },
  { codigo: 16, nome: 'Pres Prudente', municipio: 'Presidente Prudente', razaoSocial: 'Ciapetro Distribuidora De Combustiveis Ltda', cnpj: '01.466.091/0016-02' },
  { codigo: 17, nome: 'GUARARAPES', municipio: 'GUARARAPES', razaoSocial: CIAPETRO, cnpj: '01.466.091/0017-85' },
  { codigo: 18, nome: 'BAURU', municipio: 'BAURU', razaoSocial: CIAPETRO, cnpj: '01.466.091/0018-66' },
  { codigo: 19, nome: 'SARANDI', municipio: 'SARANDI', razaoSocial: CIAPETRO, cnpj: '01.466.091/0019-47' },
  { codigo: 20, nome: 'ESTEIO', municipio: 'ESTEIO', razaoSocial: CIAPETRO, cnpj: '01.466.091/0020-80' },
  { codigo: 21, nome: 'Matriz', municipio: 'Cianorte', razaoSocial: 'Ciapetro Distribuidora De Combustiveis Ltda', cnpj: '01.466.091/0021-61' },
  { codigo: 22, nome: 'CAMPO GRANDE', municipio: 'CAMPO GRANDE', razaoSocial: CIAPETRO, cnpj: '01.466.091/0022-42' },
  { codigo: 23, nome: 'BETIM', municipio: 'BETIM', razaoSocial: CIAPETRO, cnpj: '01.466.091/0023-23' },
  { codigo: 24, nome: 'CHAPECO', municipio: 'CHAPECO', razaoSocial: CIAPETRO, cnpj: '01.466.091/0024-04' },
  { codigo: 25, nome: 'RONDONOPOLIS', municipio: 'Rondonopolis', razaoSocial: 'Ciapetro Distribuidora De Combustiveis Ltda', cnpj: '01.466.091/0025-95' },
  { codigo: 26, nome: 'RIO GRANDE', municipio: 'RIO GRANDE', razaoSocial: CIAPETRO, cnpj: '01.466.091/0026-76' },
  { codigo: 27, nome: 'VARZEA G. II', municipio: 'VARZEA GRANDE', razaoSocial: CIAPETRO, cnpj: '01.466.091/0027-57' },
  { codigo: 28, nome: 'SINOP', municipio: 'SINOP', razaoSocial: CIAPETRO, cnpj: '01.466.091/0028-38' },
  { codigo: 29, nome: 'SÃO GONÇALO', municipio: 'SAO GONCALO DO SAPUCAI', razaoSocial: CIAPETRO, cnpj: '01.466.091/0029-19' },
  { codigo: 30, nome: 'ARAÇATUBA', municipio: 'ARACATUBA', razaoSocial: CIAPETRO, cnpj: '01.466.091/0030-52' },
  { codigo: 31, nome: 'RIO VERDE', municipio: 'RIO VERDE', razaoSocial: CIAPETRO, cnpj: '01.466.091/0031-33' },
  { codigo: 32, nome: 'CIANORTE II', municipio: 'CIANORTE', razaoSocial: CIAPETRO, cnpj: '01.466.091/0032-14' },
  { codigo: 33, nome: 'ARAUCARIA II', municipio: 'ARAUCARIA', razaoSocial: CIAPETRO, cnpj: '01.466.091/0033-03' },
  { codigo: 34, nome: 'LONDRINA', municipio: 'LONDRINA', razaoSocial: CIAPETRO, cnpj: '01.466.091/0034-86' },
  { codigo: 91, nome: 'Mc Incorp', municipio: 'Cianorte', razaoSocial: 'Mc Incorporação Imobiliaria Ltda', cnpj: '08.291.131/0001-87' },
  { codigo: 92, nome: 'A.P. Mandaguari', municipio: 'Mandaguari', razaoSocial: 'Auto Posto Mandaguari', cnpj: '17.982.502/0001-68' },
  { codigo: 93, nome: 'Teciap', municipio: 'Rondonopolis', razaoSocial: 'Teciap - Terminais E Armazens Gerais Ltda', cnpj: '20.404.196/0001-97' },
  { codigo: 94, nome: 'O. P. Incorp.', municipio: 'Cianorte', razaoSocial: 'O P Incorporacoes Imobiliarias Ltda', cnpj: '21.183.402/0001-49' },
  { codigo: 95, nome: 'Mha Incorp.', municipio: 'Cianorte', razaoSocial: 'Mha Incorporacoes Imobiliarias Ltda', cnpj: '21.183.332/0001-29' },
  { codigo: 96, nome: 'P.Queluz', municipio: 'Queluz', razaoSocial: 'Posto Cidade Queluz Ltda', cnpj: '20.311.418/0001-27' },
  { codigo: 97, nome: 'MRP GUARARAPES', municipio: 'GUARARAPES', razaoSocial: 'MRP COMERCIO DE DERIVADOS DE PETROLEO LTDA', cnpj: '24.156.987/0001-04' },
  { codigo: 98, nome: 'SEA TRADING PR', municipio: 'Cianorte', razaoSocial: 'Ciapetro Trading Comercial Importadora E Exportadora Ltda', cnpj: '24.155.554/0001-26' },
  { codigo: 99, nome: 'SEA TRADING SP', municipio: 'Barueri', razaoSocial: 'Ciapetro Trading Comercial Importadora E Exportadora Ltda', cnpj: '24.155.554/0003-98' },
  { codigo: 100, nome: 'SEA TRADING RS', municipio: 'Esteio', razaoSocial: 'Ciapetro Trading Comercial Importadora E Exportadora Ltda', cnpj: '24.155.554/0002-07' },
  { codigo: 101, nome: 'SEA TRADING PE', municipio: 'Recife', razaoSocial: 'Ciapetro Trading Comercial Importadora E Exportadora Ltda', cnpj: '24.155.554/0004-79' },
  { codigo: 102, nome: 'MRP CIANORTE', municipio: 'CIANORTE', razaoSocial: 'MRP COMERCIO DE DERIVADOS DE PETROLEO LTDA', cnpj: '24.156.987/0002-87' },
  { codigo: 110, nome: 'Mc Incorp Ms', municipio: 'Campo Grande', razaoSocial: 'Mc - Incorporacao Imobiliaria Ltda. - Epp', cnpj: '08.291.131/0002-68' },
  { codigo: 111, nome: 'MC INCORP ES', municipio: 'VITORIA', razaoSocial: 'MC INCORPORACAO IMOBILIARIA LTDA.', cnpj: '08.291.131/0003-49' },
  { codigo: 121, nome: 'CIA ADVISER', municipio: 'CIANORTE', razaoSocial: 'CIA ADVISER LTDA', cnpj: '49.814.253/0001-98' },
  { codigo: 122, nome: 'MRO NEGOCIOS', municipio: 'CIANORTE', razaoSocial: 'MRO NEGOCIOS IMOBILIARIOS LTDA', cnpj: '51.039.237/0001-17' },
  { codigo: 150, nome: 'Tct', municipio: 'Paulinia', razaoSocial: 'Tct - Terminal Ciapetro Taurus Ltda', cnpj: '24.742.812/0001-70' },
  { codigo: 152, nome: 'SG INATIVA', municipio: 'SAO GONCALO DO SAPUCAI', razaoSocial: CIAPETRO, cnpj: '' },
  { codigo: 153, nome: 'CIAPETRO ENERGY', municipio: 'Cianorte', razaoSocial: 'CIAPETRO ENERGY LTDA', cnpj: '48.042.001/0001-25' },
  { codigo: 154, nome: 'OLIVER HOLDING', municipio: 'Cianorte', razaoSocial: 'OLIVER HOLDING DE INVESTIMENTOS LTDA', cnpj: '55.457.536/0001-22' },
  { codigo: 155, nome: 'OLIVER TRADE', municipio: 'Cianorte', razaoSocial: 'OLIVER TRADE HOLDING DE INVESTIMENTOS LTDA', cnpj: '55.489.282/0001-24' },
  { codigo: 156, nome: 'AGROPECUARIA PI', municipio: 'Cianorte', razaoSocial: 'AGROPECUARIA PINHEIRO BONITO LTDA', cnpj: '55.495.594/0001-40' },
  { codigo: 157, nome: 'MHA HOLDING', municipio: 'Cianorte', razaoSocial: 'MHA HOLDING DE INVESTIMENTOS LTDA', cnpj: '55.618.416/0001-60' },
  { codigo: 158, nome: 'AMPLIAR HOLDING', municipio: 'Cianorte', razaoSocial: 'AMPLIAR HOLDING DE INVESTIMENTOS LTDA', cnpj: '55.807.247/0001-06' },
  { codigo: 159, nome: 'VANGUARDA HOLD', municipio: 'Cianorte', razaoSocial: 'VANGUARDA HOLDING DE INVESTIMENTOS LTDA', cnpj: '55.846.457/0001-03' },
  { codigo: 160, nome: 'SUPRIR HOLDING', municipio: 'Cianorte', razaoSocial: 'SUPRIR HOLDING LTDA', cnpj: '56.321.996/0001-91' },
  { codigo: 161, nome: 'SUPPORT INVESTI', municipio: 'Cianorte', razaoSocial: 'SUPPORT INVESTIMENTOS LTDA', cnpj: '57.368.149/0001-45' },
  { codigo: 200, nome: 'M & F', municipio: 'CIANORTE', razaoSocial: 'M & F', cnpj: '60.888.766/0001-86' },
  { codigo: 201, nome: 'OLIVEIRA ADM', municipio: 'CIANORTE', razaoSocial: 'OLIVEIRA ADMINISTRACAO DE BENS PROPRIOS LTDA', cnpj: '65.455.689/0001-94' },
  { codigo: 202, nome: 'FLUXO HOLDING', municipio: 'CIANORTE', razaoSocial: 'FLUXO HOLDING CAPITAL LTDA', cnpj: '68.851.150/0001-42' },
];

const soDigitos = (s: string) => s.replace(/\D/g, '');
const POR_CNPJ = new Map(EMPRESAS_SISPETRO.filter(e => e.cnpj).map(e => [soDigitos(e.cnpj), e]));
const POR_CODIGO = new Map(EMPRESAS_SISPETRO.map(e => [e.codigo, e]));

export function empresaSispetroPorCnpj(cnpj: string | undefined): EmpresaSispetro | null {
  return POR_CNPJ.get(soDigitos(cnpj ?? '')) ?? null;
}

export function empresaSispetroPorCodigo(codigo: number | null | undefined): EmpresaSispetro | null {
  return codigo == null ? null : POR_CODIGO.get(codigo) ?? null;
}
