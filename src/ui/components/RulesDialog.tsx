import { COMBO_CATEGORIES, CATEGORY_LABELS, DEFAULT_RULES, DICE_COUNT, ROUNDS } from '../../domain/index.ts';
import { Dialog } from './Dialog.tsx';
import { DownloadIcon } from './Icons.tsx';

const HOW_TO_FORM: Readonly<Record<(typeof COMBO_CATEGORIES)[number], string>> = {
  F: 'Uma trinca e um par (ex.: 3-3-3 e 5-5).',
  S: 'Sequência com os 5 dados (1-2-3-4-5 ou 2-3-4-5-6).',
  Q: 'Quatro dados com o mesmo número (ex.: 6-6-6-6-2).',
  B: 'Os cinco dados com o mesmo número.',
};

/**
 * The rules, as printed on the PDF sheet, but with every point value read
 * from the same configuration that scores the game, so the two can never
 * disagree.
 */
export function RulesDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { comboPoints, bocaBonus } = DEFAULT_RULES;
  return (
    <Dialog open={open} title="Regras do General Bozó" onClose={onClose} wide>
      <section className="rules">
        <h3>Como jogar</h3>
        <p>
          A partida tem <strong>{ROUNDS} rodadas</strong>, com {DICE_COUNT} dados e um copo. Na sua vez, o jogador
          tem até <strong>3 lançamentos</strong>: no 1º joga os {DICE_COUNT} dados; no 2º e no 3º pode separar os
          dados que quer manter e relançar o resto. Ao terminar, anota os pontos numa casa livre. Cada casa só
          pode ser preenchida uma vez, e cada jogador preenche exatamente uma casa por rodada.
        </p>

        <h3>Pontuação</h3>
        <div className="table-scroll">
          <table className="rules__table">
            <thead>
              <tr>
                <th scope="col">Casa</th>
                <th scope="col">Como formar</th>
                <th scope="col" className="num">
                  Normal
                </th>
                <th scope="col" className="num">
                  Boca
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">F1 a F6</th>
                <td>Soma só os dados iguais à face escolhida (ex.: três dados 4 em F4 = 12).</td>
                <td className="num">Soma</td>
                <td className="num">—</td>
              </tr>
              {COMBO_CATEGORIES.map((category) => (
                <tr key={category}>
                  <th scope="row" className="rules__combo">
                    {category}
                    <span className="rules__combo-name">{CATEGORY_LABELS[category].name}</span>
                  </th>
                  <td>{HOW_TO_FORM[category]}</td>
                  <td className="num">{comboPoints[category]}</td>
                  <td className="num">{comboPoints[category] + bocaBonus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3>Detalhes</h3>
        <ul>
          <li>
            <strong>Jogada de boca:</strong> no modo De Boca, Full, Seguida, Quadra ou Bozó feitos logo no 1º
            arremesso valem +{bocaBonus} pontos. Pela regra tradicional, se combinado antes da partida, Bozó de
            boca vence a partida na hora (opção na configuração).
          </li>
          <li>
            <strong>Pedir baixo:</strong> o jogador pode “pedir baixo” para valerem as faces de baixo dos dados
            (as viradas para a mesa). Precisa ser anunciado antes de levantar o copo. Não muda a forma de
            anotar.
          </li>
          <li>
            <strong>Queimar jogada (0 pts):</strong> se não conseguir nenhuma combinação livre depois dos 3
            lançamentos, o jogador escolhe uma casa vazia e marca 0.
          </li>
          <li>
            <strong>Fim de jogo:</strong> depois das {ROUNDS} rodadas, somam-se todas as casas. Vence quem tiver
            o maior total. Empatados dividem a posição, e a seguinte é pulada: com dois empatados em 1º, o próximo fica em 3º.
          </li>
        </ul>

        <a className="button button--ghost" href={`${import.meta.env.BASE_URL}regras-general-bozo.pdf`} download>
          <DownloadIcon /> Regras e folha de pontuação (PDF para imprimir)
        </a>
      </section>
    </Dialog>
  );
}
