/* ── Exercise Info: step-by-step guide per exercise & variation ── */

const EXERCISE_GUIDE = {
  "Flexão de Braço": {

    variations: {
      "Flexão no Joelho": {
        steps: [
          "Apoie os joelhos no chão, mãos na largura dos ombros",
          "Mantenha o corpo reto do joelho à cabeça — não deixe o quadril cair",
          "Desça o peito até quase tocar o chão (2 segundos)",
          "Empurre de volta até os braços ficarem quase estendidos (1 segundo)",
          "Inspire descendo, expire subindo"
        ],
        tip: "Perfeita para iniciantes. Foque na postura antes de aumentar as reps.",
        mistake: "Quadril caindo — contraia o abdômen durante todo o movimento."
      },
      "Flexão Normal": {
        steps: [
          "Posição de prancha: mãos na largura dos ombros, dedos para frente",
          "Corpo reto da cabeça aos calcanhares — ative o core e os glúteos",
          "Desça devagar (2s) até o peito quase tocar o chão",
          "Cotovelos a ~45° do corpo — não abram para os lados",
          "Empurre forte para cima (1s) mantendo o alinhamento"
        ],
        tip: "Cotovelos para frente, não para fora — protege o ombro e ativa mais o tríceps.",
        mistake: "Quadril alto ou baixo demais. Imagine uma linha reta da cabeça ao calcanhar."
      },
      "Flexão Diamante": {
        steps: [
          "Junte as mãos formando um losango (polegares e indicadores se tocam)",
          "Posicione as mãos abaixo do centro do peito",
          "Corpo reto e core ativo como na flexão normal",
          "Desça até o peito quase tocar as mãos",
          "Cotovelos ficam próximos do tronco durante todo o movimento"
        ],
        tip: "Ativa muito mais o tríceps que a flexão normal. Excelente para definição.",
        mistake: "Cotovelos abrindo para fora — perde completamente o trabalho no tríceps."
      },
      "Flexão Arqueiro": {
        steps: [
          "Mãos bem abertas, muito além da largura dos ombros",
          "Ao descer, dobre apenas um braço e estenda o outro lateralmente",
          "O braço estendido serve de apoio, não de motor",
          "Suba e alterne o lado na próxima repetição",
          "Mantenha o quadril estável e o core ativo durante a troca"
        ],
        tip: "Progressão direta para a flexão com uma mão. Comece lentamente.",
        mistake: "Rotação do quadril ao mudar de lado — mantenha o corpo alinhado o tempo todo."
      },
      "Flexão com Uma Mão": {
        steps: [
          "Uma mão centralizada abaixo do peito, outra nas costas",
          "Pés bem afastados (~duas vezes a largura dos ombros) para equilíbrio",
          "Desça devagar controlando a rotação natural do corpo",
          "Empurre forte com o único braço para subir",
          "Mantenha core e glúteo contraídos ao máximo"
        ],
        tip: "Abrir mais os pés dá mais estabilidade. Alguma rotação do corpo é normal.",
        mistake: "Rotação excessiva do quadril — é sinal de que o core não está suficientemente ativo."
      }
    }
  },

  "Agachamento": {
    variations: {
      "Agachamento Assistido": {
        steps: [
          "Segure uma estrutura firme (parede, porta, cadeira) à sua frente",
          "Pés na largura dos ombros, dedos levemente para fora (15-30°)",
          "Desça como se fosse sentar numa cadeira — empurre o quadril para trás",
          "Joelhos seguem a direção dos dedos dos pés, sem entrar para dentro",
          "Suba empurrando o chão com os calcanhares"
        ],
        tip: "Use o apoio apenas para equilíbrio, não para puxar o corpo para cima.",
        mistake: "Joelhos para dentro (valgo) — ativamente empurre-os para fora durante o movimento."
      },
      "Agachamento Normal": {
        steps: [
          "Pés na largura dos ombros, dedos levemente para fora",
          "Peito erguido, olhar levemente à frente — não olhe para baixo",
          "Inicie empurrando o quadril para trás e para baixo",
          "Desça até as coxas ficarem paralelas ao chão (ou mais fundo)",
          "Suba empurrando o chão com os calcanhares, mantendo o torso ereto"
        ],
        tip: "Os calcanhares nunca devem sair do chão. Se saírem, trabalhe a mobilidade do tornozelo.",
        mistake: "Torso dobrando muito para frente — fortaleça o core e melhore a mobilidade do tornozelo."
      },
      "Agachamento Búlgaro": {
        steps: [
          "Apoie o peito do pé de trás em um banco ou cadeira (40-50cm)",
          "Perna da frente à distância de um passo e meio à frente do banco",
          "Desça até o joelho de trás quase tocar o chão",
          "Joelho da frente segue a direção dos dedos dos pés",
          "Suba empurrando o calcanhar da perna da frente no chão"
        ],
        tip: "Torso ereto ou levemente inclinado à frente. A maior parte do peso fica na perna da frente.",
        mistake: "Joelho da frente passando muito além do pé — posicione o pé mais à frente."
      },
      "Pistol Squat": {
        steps: [
          "Fique em um pé só, outro estendido à frente paralelo ao chão",
          "Braços à frente para contra-peso e equilíbrio",
          "Desça devagar em um único pé até a coxa tocar a panturrilha",
          "Mantenha o calcanhar no chão e o torso o mais ereto possível",
          "Suba empurrando forte o calcanhar contra o chão"
        ],
        tip: "Use um apoio ou caixa baixa inicialmente. Domine o agachamento normal antes.",
        mistake: "Calcanhar saindo do chão — trabalhe mobilidade de tornozelo e força de panturrilha primeiro."
      }
    }
  },

  "Barra Fixa": {
    variations: {
      "Remada Australiana": {
        steps: [
          "Posicione uma barra horizontal na altura do quadril (mesa, barras baixas)",
          "Deite abaixo da barra com pegada pronada na largura dos ombros",
          "Corpo reto da cabeça aos calcanhares — core ativo",
          "Puxe o peito em direção à barra, cotovelos a ~45°",
          "Desça de forma controlada até os braços ficarem completamente estendidos"
        ],
        tip: "Quanto mais horizontal o corpo, mais difícil. Eleve os pés em um banco para aumentar a intensidade.",
        mistake: "Quadril caindo — mantenha o corpo rígido como uma prancha durante todo o movimento."
      },
      "Barra Assistida": {
        steps: [
          "Coloque uma faixa elástica na barra e apoie um joelho ou os pés nela",
          "Pegada levemente além da largura dos ombros",
          "Puxe o queixo acima da barra iniciando o movimento com os cotovelos",
          "Pense em 'puxar os cotovelos para baixo e para trás'",
          "Desça de forma lenta e controlada (3 segundos)"
        ],
        tip: "Use a menor resistência elástica que conseguir. Vá reduzindo gradualmente.",
        mistake: "Puxar apenas com os braços — inicie ativando as costas. Pense em 'quebrar a barra ao meio'."
      },
      "Barra Supinada": {
        steps: [
          "Pegada supinada (palmas voltadas para você), mãos na largura dos ombros",
          "Braços estendidos, escápulas levemente retraídas antes de iniciar",
          "Puxe o queixo acima da barra iniciando pelo movimento dos cotovelos",
          "Mantenha o corpo levemente inclinado para trás",
          "Desça de forma lenta e controlada (3 segundos)"
        ],
        tip: "A pegada supinada ativa mais o bíceps. Ótima progressão da barra assistida.",
        mistake: "Balanço do corpo para pegar impulso — use o core para estabilizar."
      },
      "Barra Pronada": {
        steps: [
          "Pegada pronada (palmas para longe), mãos levemente além dos ombros",
          "Braços estendidos, ative as escápulas antes de puxar",
          "Puxe até o queixo passar da barra ou o peito tocá-la",
          "Cotovelos se movem para baixo e para trás",
          "Desça completamente com controle total"
        ],
        tip: "É mais difícil que a supinada. Foque na ativação das costas desde o início do movimento.",
        mistake: "Encolher os ombros — mantenha as escápulas retraídas e deprimidas durante todo o movimento."
      },
      "Muscle Up": {
        steps: [
          "Pegada pronada, inicie com um pull-up explosivo acima da barra",
          "No ponto mais alto do pull-up, incline o torso para frente",
          "Passe os cotovelos acima da barra rapidamente (a transição)",
          "Empurre para cima como em um dip para concluir o movimento",
          "Desça de forma controlada invertendo toda a sequência"
        ],
        tip: "Domine 10+ barras e 15+ dips antes de tentar. A transição precisa ser treinada separada.",
        mistake: "Ignorar a fase de transição — pratique ela especificamente com a barra mais baixa."
      }
    }
  },

  "Remada invertida (mesa)": {
    variations: {
      "Mesa / bancada estável": {
        steps: [
          "Coloque as mãos na borda firme da mesa (pegada pronada), ombros acima das mãos",
          "Afaste os pés até o corpo formar linha reta — cabeça, tronco e pernas alinhados",
          "Aperte glúteo e abdômen; puxe o peito em direção à borda da mesa",
          "Cotovelos descem para trás e ligeiramente para fora (~45°)",
          "Desça com controle mantendo o quadril alinhado (não deixe cair)"
        ],
        tip: "Quanto mais baixo o tronco (pés mais longe), mais difícil. Comece com pés mais perto da mesa.",
        mistake: "Quadril em ponta — pense em prancha com puxada; corpo rígido o tempo todo."
      },
      "Barra baixa ou escada": {
        steps: [
          "Mesma mecânica da remada invertida, usando um degrau ou barra rígida na altura do quadril",
          "Mãos na largura dos ombros, corpo em prancha sob a barra",
          "Puxe o esterno em direção à barra com escápulas estáveis",
          "Desça até braços quase estendidos sem perder alinhamento"
        ],
        tip: "Ótima progressão rumo à barra fixa quando tiveres acesso a uma barra alta.",
        mistake: "Ombros subindo para as orelhas — mantém escápulas neutras ou levemente retráidas."
      },
      "Banco inclinado": {
        steps: [
          "Apoie as escápulas na borda superior do banco inclinado, pés no chão",
          "Corpo em linha reta da cabeça aos calcanhares",
          "Puxe o peito em direção ao banco, cotovelos para trás",
          "Controla a fase excêntrica por 2–3 segundos"
        ],
        tip: "Ajusta a altura do banco para controlar a intensidade.",
        mistake: "Puxar com o pescoço — o movimento vem das costas e braços, não da cabeça."
      }
    }
  },

  "Prancha": {
    variations: {
      "Prancha no Joelho": {
        steps: [
          "Apoie os antebraços no chão com cotovelos abaixo dos ombros",
          "Joelhos apoiados, corpo reto do joelho à cabeça",
          "Contraia o abdômen como se fosse apanhar um soco",
          "Respire normalmente — nunca prenda a respiração",
          "Olhe para o chão levemente à frente para manter o pescoço neutro"
        ],
        tip: "Aperte o glúteo junto com o abdômen. Protege a lombar e aumenta a ativação.",
        mistake: "Prender a respiração — mantenha a respiração constante e controlada."
      },
      "Prancha Normal": {
        steps: [
          "Antebraços no chão, cotovelos diretamente abaixo dos ombros",
          "Corpo reto da cabeça aos calcanhares — sem curva na lombar",
          "Contraia abdômen, glúteos e quadríceps simultaneamente",
          "Pressione os antebraços contra o chão para aumentar a ativação",
          "Mantenha o pescoço neutro — não olhe para frente"
        ],
        tip: "Aperte o glúteo junto com o abdômen. Protege a lombar e intensifica o exercício.",
        mistake: "Quadril alto ('bunda para o ar') — o corpo deve estar reto como uma tábua."
      },
      "Prancha com Elevação": {
        steps: [
          "Comece na posição de prancha normal nos antebraços",
          "Levante um braço à frente ou para o lado por 2-3 segundos",
          "Mantenha o quadril completamente estável — zero rotação",
          "Retorne o braço e alterne o lado",
          "Core e glúteo super ativados para compensar o desequilíbrio"
        ],
        tip: "Tente elevar o braço e a perna opostos ao mesmo tempo (bird-dog) para maior desafio.",
        mistake: "Rotação do quadril ao elevar o braço — imagine um copo d'água sobre as costas."
      },
      "Prancha Lateral": {
        steps: [
          "Deite de lado, apoie no antebraço com cotovelo abaixo do ombro",
          "Pés empilhados um sobre o outro",
          "Eleve o quadril até o corpo formar uma linha reta lateral",
          "Braço livre estendido para cima ou na cintura",
          "Contraia os oblíquos e mantenha o quadril elevado pelo tempo determinado"
        ],
        tip: "Para facilitar, apoie o joelho inferior no chão. Aumente o tempo gradualmente.",
        mistake: "Quadril caindo ou rotacionando para frente/trás — mantenha o plano lateral perfeito."
      },
      "Dragon Flag": {
        steps: [
          "Deite em um banco ou no chão, segure apoio firme atrás da cabeça",
          "Eleve o corpo todo com os pés apontados para o teto",
          "Apenas os ombros e escápulas tocam o banco",
          "Desça controladamente mantendo o corpo rígido como uma tábua",
          "Não dobre o quadril — o corpo desce em bloco como um pêndulo"
        ],
        tip: "Comece apenas com a fase negativa (só descendo) até dominar o controle.",
        mistake: "Quadril dobrando ao descer — perde toda a ativação do core e sobrecarrega a lombar."
      }
    }
  },

  "Mergulho (Dips)": {
    variations: {
      "Dips no Banco": {
        steps: [
          "Sente na borda de um banco ou cadeira firme, mãos ao lado dos quadris",
          "Pés no chão com joelhos dobrados (mais fácil) ou estendidos (mais difícil)",
          "Deslize para fora, apoio apenas nas mãos com os braços estendidos",
          "Desça dobrando os cotovelos até os braços chegarem a ~90°",
          "Empurre de volta até os cotovelos quase se estenderem"
        ],
        tip: "Mantenha as costas próximas ao banco. Quanto mais longe, mais sobrecarga nos ombros.",
        mistake: "Ombros subindo em direção às orelhas — deprime as escápulas antes de começar."
      },
      "Dips nas Paralelas": {
        steps: [
          "Suba nas barras paralelas com braços estendidos e core ativo",
          "Incline levemente o torso para frente para ativar mais o peitoral",
          "Desça controladamente até os cotovelos chegarem a ~90°",
          "Cotovelos próximos ao tronco (mais tríceps) ou levemente abertos (mais peito)",
          "Empurre para cima de forma controlada sem travar os cotovelos"
        ],
        tip: "Nunca desça além de 90° — sobrecarga no ombro. 90° já é suficiente e seguro.",
        mistake: "Corpo balançando para frente e para trás — use o core para manter o controle."
      },
      "Dips com Peso": {
        steps: [
          "Use um cinto de lastro, colete ou mochila com peso",
          "Técnica idêntica ao Dips nas Paralelas — peso exige ainda mais atenção",
          "Comece com pouco peso (2-5kg) e progrida gradualmente",
          "Reduza a velocidade da descida (3 segundos) para maior controle",
          "Se sentir qualquer dor no ombro, reduza o peso imediatamente"
        ],
        tip: "Domine 15+ dips limpos antes de adicionar qualquer peso. Qualidade antes de quantidade.",
        mistake: "Adicionar peso sem técnica consolidada — risco real de lesão no ombro."
      },
      "Korean Dips": {
        steps: [
          "Segure a barra atrás do corpo com pegada reversa (palmas para fora)",
          "Braços estendidos, barra ao nível do quadril ou levemente acima",
          "Desça dobrando os cotovelos para trás enquanto o quadril fica à frente da barra",
          "Mantenha o torso ereto e o core ativo durante todo o movimento",
          "Empurre para cima retornando à posição inicial"
        ],
        tip: "Exercício avançado que exige boa mobilidade de ombro. Aqueça muito bem antes.",
        mistake: "Inclinar o torso para frente — mantenha o peito erguido durante todo o movimento."
      }
    }
  },

  "Elevação de Pernas": {
    variations: {
      "Knee Raises": {
        steps: [
          "Suspenda-se em uma barra com pegada firme e ombros estabilizados",
          "Dobre os joelhos e puxe-os em direção ao peito",
          "Contraia o abdômen forte no ponto mais alto",
          "Segure 1 segundo no topo antes de descer",
          "Desça as pernas de forma controlada — não balance"
        ],
        tip: "Iniciar com a pelve retrovertida (bunda levemente para frente) aumenta a ativação do abdômen.",
        mistake: "Usar o balanço para subir os joelhos — o movimento deve ser puro e controlado."
      },
      "Leg Raises": {
        steps: [
          "Suspenda-se em uma barra com os braços estendidos",
          "Mantenha as pernas estendidas ou levemente dobradas",
          "Eleve as pernas até ficarem paralelas ao chão ou além (90°+)",
          "Contraia o abdômen forte no ponto mais alto",
          "Desça lentamente — não deixe as pernas caírem por gravidade"
        ],
        tip: "A descida controlada (fase negativa) é metade do exercício — não pule essa parte.",
        mistake: "Inclinar o corpo para trás ao subir as pernas — mantenha o torso estável."
      },
      "Toes to Bar": {
        steps: [
          "Suspenda-se na barra com pegada confortável (supinada ou pronada)",
          "Ative o core e os ombros — não fique pendurado passivamente",
          "Eleve as pernas com os joelhos estendidos até os pés tocarem a barra",
          "Controle a descida sem soltar completamente o core",
          "Evite o balanço excessivo entre as repetições"
        ],
        tip: "Se ainda não chega à barra, eleve até onde conseguir com boa forma. A amplitude vem com o tempo.",
        mistake: "Kipping excessivo para compensar a falta de força — construa a força primeiro."
      },
      "Dragon Flag": {
        steps: [
          "Deite em um banco firme, segure o apoio atrás da cabeça",
          "Eleve o corpo todo em bloco até os pés apontarem para o teto",
          "Apenas os ombros e escápulas ficam apoiados no banco",
          "Desça controladamente mantendo o corpo completamente rígido",
          "Foco total no abdômen e nos flexores do quadril durante a descida"
        ],
        tip: "Comece apenas com a fase negativa (só descendo devagar) até dominar o controle.",
        mistake: "Dobrar o quadril ao descer — perde o trabalho do core e sobrecarrega a lombar."
      }
    }
  }
};

function _muscleTagsHtml(muscles) {
  if (!muscles) return "";
  const tag = (name, bg, color, border) =>
    `<span style="font-size:.62rem;background:${bg};color:${color};padding:.18rem .5rem;
                  border-radius:100px;border:1px solid ${border};white-space:nowrap">${name}</span>`;

  const rows = [];
  if (muscles.primary?.length)
    rows.push(`<div style="display:flex;gap:.3rem;align-items:center;flex-wrap:wrap">
      <span style="font-size:.58rem;color:#556080;min-width:70px">🎯 PRIMÁRIO</span>
      ${muscles.primary.map(m => tag(m,"rgba(30,136,229,.15)","#60A5FA","rgba(30,136,229,.3)")).join("")}
    </div>`);
  if (muscles.secondary?.length)
    rows.push(`<div style="display:flex;gap:.3rem;align-items:center;flex-wrap:wrap">
      <span style="font-size:.58rem;color:#556080;min-width:70px">⚡ SECUNDÁRIO</span>
      ${muscles.secondary.map(m => tag(m,"rgba(124,58,237,.12)","#A78BFA","rgba(124,58,237,.25)")).join("")}
    </div>`);
  if (muscles.stabilizers?.length)
    rows.push(`<div style="display:flex;gap:.3rem;align-items:center;flex-wrap:wrap">
      <span style="font-size:.58rem;color:#556080;min-width:70px">🔧 ESTAB.</span>
      ${muscles.stabilizers.map(m => tag(m,"rgba(75,85,99,.2)","#9CA3AF","rgba(75,85,99,.3)")).join("")}
    </div>`);

  return `<div style="display:flex;flex-direction:column;gap:.4rem;margin-top:.5rem">${rows.join("")}</div>`;
}

function showExerciseInfo(exerciseName, variation) {
  const guide = EXERCISE_GUIDE[exerciseName];
  if (!guide) { toast("Instruções não disponíveis para este exercício.", "ℹ️"); return; }

  const vData   = guide.variations[variation] || Object.values(guide.variations)[0];
  const usedVar = guide.variations[variation] ? variation : Object.keys(guide.variations)[0];
  const exData  = S.exercises.find(e => e.name === exerciseName);

  $("#ex-info-name").text(exerciseName);
  $("#ex-info-var").text(usedVar);
  $("#ex-info-muscles").html(_muscleTagsHtml(exData?.muscles));

  const stepsHtml = vData.steps.map((s, i) => `
    <div style="display:flex;gap:.75rem;margin-bottom:.65rem;align-items:flex-start">
      <span style="min-width:24px;height:24px;border-radius:50%;background:#1E88E5;flex-shrink:0;
                   display:flex;align-items:center;justify-content:center;
                   font-size:.7rem;font-weight:800;color:#fff;margin-top:1px">${i + 1}</span>
      <p style="color:#EEF2FF;font-size:.85rem;line-height:1.55">${s}</p>
    </div>`).join("");

  const tipHtml = `
    <div style="background:rgba(16,185,129,.08);border:1px solid rgba(16,185,129,.25);
                border-radius:10px;padding:.8rem;margin-top:1rem">
      <p style="color:#34D399;font-size:.72rem;font-weight:700;letter-spacing:.05em;margin-bottom:.3rem">💡 DICA</p>
      <p style="color:#A7F3D0;font-size:.83rem;line-height:1.5">${vData.tip}</p>
    </div>`;

  const mistakeHtml = `
    <div style="background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.2);
                border-radius:10px;padding:.8rem;margin-top:.75rem">
      <p style="color:#F87171;font-size:.72rem;font-weight:700;letter-spacing:.05em;margin-bottom:.3rem">⚠️ ERRO COMUM</p>
      <p style="color:#FCA5A5;font-size:.83rem;line-height:1.5">${vData.mistake}</p>
    </div>`;

  $("#ex-info-body").html(`
    <p class="sys-header" style="margin-bottom:.85rem">EXECUÇÃO PASSO A PASSO</p>
    ${stepsHtml}
    ${tipHtml}
    ${mistakeHtml}
  `);

  showModal("ex-info-modal");
}
