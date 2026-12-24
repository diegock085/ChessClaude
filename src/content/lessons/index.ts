import type { Lesson } from '@/core/lesson/types'
import { caroKann } from './caro-kann'
import { eslava } from './eslava'
import { francesa } from './francesa'
import { gambitoDaDama } from './gambito-da-dama'
import { gambitoDaDamaRecusado } from './gambito-da-dama-recusado'
import { indiaDoRei } from './india-do-rei'
import { ruyLopez } from './ruy-lopez'
import { siciliana } from './siciliana'
import { atividadeDasPecas } from './atividade-das-pecas'
import { estruturaDePeoes } from './estrutura-de-peoes'
import { italiana } from './italiana'
import { lucena } from './lucena'
import { matesBasicos } from './mates-basicos'
import { montarUmPlano } from './montar-um-plano'
import { oposicao } from './oposicao'
import { pecasPenduradas } from './pecas-penduradas'
import { peoesPassados } from './peoes-passados'
import { philidor } from './philidor'
import { reiEPeao } from './rei-e-peao'
import { segurancaDoRei } from './seguranca-do-rei'
import { taticas } from './taticas'

/** Em cada área, na ordem sugerida de estudo. */
export const LESSONS: Lesson[] = [
  pecasPenduradas, taticas, segurancaDoRei, atividadeDasPecas, estruturaDePeoes, montarUmPlano,
  matesBasicos, oposicao, reiEPeao, peoesPassados, philidor, lucena,
  italiana, ruyLopez, gambitoDaDamaRecusado, caroKann, siciliana, francesa, gambitoDaDama, eslava, indiaDoRei,
]
