// Ritsu watches the price of staying in. Hidden dice are enumerated, never read from the other seat.
const ritsu = (() => {
  function possibleOpponents({ faces, opponentClaim, rerolled, lastClaim, score }) {
    const outcomes = [];
    const trial = [...faces];
    function count() {
      if (trial.length < 3) {
        for (let face = 1; face <= 6; face++) {
          trial.push(face);
          count();
          trial.pop();
        }
        return;
      }
      const opponent = score({ hand: trial, showIndex: faces.length === 2 ? 1 : null, claim: opponentClaim, rerolled });
      // A previously exposed bluff weakens the signal from a triple declaration.
      const weight = opponentClaim && opponent.isTriple ? (lastClaim === 'bluff' ? 2 : 6) : 1;
      outcomes.push({ value: opponent.value, lie: Boolean(opponentClaim && !opponent.isTriple), weight });
    }
    count();
    return outcomes;
  }

  // Two points for a win and one for a draw, weighted by the public declaration.
  function showdownPoints(hand, lie, outcomes) {
    let total = 0;
    for (const opponent of outcomes) {
      const difference = lie === opponent.lie ? hand.value - opponent.value : lie ? -1 : 1;
      if (difference > 0) total += 2 * opponent.weight;
      else if (difference === 0) total += opponent.weight;
    }
    return total;
  }

  function soulReroll({ hand, publicIndex, ...table }) {
    const outcomes = possibleOpponents(table);
    function points(dice, rerolled) {
      // Ritsu shows a second die and declares every real triple in a soul match.
      const scored = table.score({ hand: dice, showIndex: (publicIndex + 1) % 3, rerolled, claim: true });
      return showdownPoints(scored, false, outcomes);
    }
    let best = 6 * points(hand, false);
    let choice = null;
    for (const index of hand.keys()) {
      if (index === publicIndex) continue;
      const trial = [...hand];
      let sum = 0;
      for (let face = 1; face <= 6; face++) {
        trial[index] = face;
        sum += points(trial, true);
      }
      if (sum > best) {
        best = sum;
        choice = index;
      }
    }
    return choice;
  }

  function betAction({ hand, claim, raisedOwnOpen, pot, chips, options, random, ...table }) {
    const outcomes = possibleOpponents(table);
    const equity = showdownPoints(hand, Boolean(claim && !hand.isTriple), outcomes)
      / (2 * outcomes.reduce((sum, opponent) => sum + opponent.weight, 0));
    const coin = random();
    if (options.call !== undefined) {
      const call = options.call;
      // The pot supplied here includes only chips that Ritsu can win.
      const price = call / (pot + call);
      const reserve = .12 * call / chips;
      const margin = equity + .12 * (coin - .5) - (price + reserve);
      if (margin < 0) {
        // Ritsu will pay a little extra when it was his invitation to begin with.
        return raisedOwnOpen && equity > 0 && margin >= -.07 ? 'call' : 'fold';
      }
      if (equity > .88 && options.allin && coin < .18) return 'allin';
      if (equity > .64 && options.raise && coin < .62) return 'raise';
      return 'call';
    }
    if (options.allin && equity > .92 && coin < .15) return 'allin';
    if (options.bet4 && equity > .76 && coin < .75) return 'bet4';
    if (options.bet2 && (equity > .48 || (equity < .24 && coin < .16))) return 'bet2';
    return 'check';
  }

  const voices = {
    lobby: ['あと一卓だけ。今夜は俺も、こっちの席。', 'チップは二十枚ずつ。数えていいよ、俺も数えるから。', 'その椅子、座り心地はどう？　いつも向こうからしか見てなくて。'],
    greet: ['ひとつ、表へ。……あ、進行は俺の仕事じゃなかった。', '一個目をどうぞ。俺はもう決めた。', 'さっきの一局、まだ指に残ってる。次いこうか。'],
    inviteShow: ['もうひとつ見せたら二点。さて、おいくらの情報かな。', 'そのまま？　振り直す？　待つのは得意だよ。', 'その指が離れたら、二個目を見るよ。'],
    inviteClaim: ['二つ並んだね。三つ目のこと、あなたの口から聞きたい。', '宣言には二枚。黙っておくなら、ここは無料。', '卓の向こうにいた頃は、ここで口を挟めなかったんだ。言う？'],
    extension: ['閉店のベルだ。……鍵は俺が持ってる。あと少しだけ。', '延長する気？　じゃあ入口の札、裏返したままにしとこ。'],
    show: ['これを見せて二点。ちょうどいい取引。', 'はい、二個目。最後の一個は眺めても透けないよ。', '二点は拾うよ。小銭を笑うと店長に怒られる。'],
    reroll: ['このひとつ、働きが悪い。交代。', '振り直し。今の音のほうが好き。', '一回ぶん、ここで使う。次の目は一緒に見よ。'],
    hide: ['続きは有料。', '一個で十分でしょ。安売りは閉店前だけ。', 'もう少し、このまま迷ってて。'],
    claim: ['三つとも同じ。俺の声、いつもと違う？', 'トリプル、二枚添えて。確認は手を開いてからね。', '宣言するよ。金のダイスを見るの、やめたほうがいいかも。'],
    check: ['チェック。無料なら景色を見たい。', '俺は待つ。先に値段をつけて。', '指で卓を二回。これ、客席でやってみたかった。'],
    bet2: ['二枚。……乗るか？', 'お試しで二枚。お返事は？', 'この音、好きなんだ。二枚重ねると少し高い。'],
    bet4: ['四枚置くぜ。そっちの返事が聞きたい。', '四枚でどう？　ここからは俺も見物料を取るよ。', '少し高くしようか。四枚。'],
    raise: ['その値札、俺が書き直すね。', 'そこに上乗せ。目をそらしたら損だよ。', 'せっかく客席に座ったんだ。俺からも上げる。'],
    allin: ['残り全部。……ね、いまダイスの音、止まったでしょ。', '数えなくていいよ。ここにあるだけ。', 'もう片方の手も開くね。これで全部。'],
    call: ['その値段なら、見る。', '同額。ここで帰るのは少し惜しい。', 'はい、ぴったり。お釣りはいらないね。'],
    callRaisedOpen: ['高ぇな。……けど、誘ったのは俺だ。コール。', '……ここは降りれねぇな。ああ、乗った。', 'いい返事だ。俺も乗る。開けようぜ。', '俺も男だ。自分で吹っかけといて、いまさら席は立てねぇよ。コール。'],
    fold: ['うまい値段をつけるな。ここは降りるよ。', 'それを見るなら、次の局を買う。降り。', 'チップはどうぞ。俺の最後の目はお蔵入り。'],
    foldWin: ['お買い上げなし、ね。中身は秘密。', 'そこまで？　じゃ、卓を片づけるよ。', '見せないまま勝つと、少しだけ口が軽くなる。……内緒。'],
    win: ['俺の取り分。数える指が早いのは職業病。', 'あ、勝った。客席で聞くとチップの音が違う。', 'こっちに寄せて。今日は店の売上にしないから。'],
    tie: ['一枚ずつ戻そう。ここは手が勝手に動く。', '同じ点。割り勘って言うと、急に食事みたい。', 'きれいに半分。端数で揉めなくてよかった。'],
    loss: ['……読み違えた。最後のそれ、いい目だね。', '……参った。きっちりそっちの取り分だ。', 'いい手だ。ほら、端の一枚も持ってけよ。'],
    lossAfterRaisedCall: ['……参った。いいレイズだった。', 'あそこで上げたの、効いたぜ。ほら、勝ったやつが取れよ。'],
    bluff: ['あーあ。さっき指が止まったの、見てた？', '嘘でした。伝票には正直に書いておく。', '数は誤魔化せても、間までは無理か。'],
    champion: ['あなたのトレー、空っぽ。……席はもう少し使っていいよ。', '閉店。最後のお客さんがあなたでよかった。', '勝った人が片づける。うちの卓はそういうことにしよ。'],
    faceRaise: ['その値段で来たか。ちょっと待って。', '上げるんだ。じゃあ暗算、やり直し。', '安く見せたつもりが、あなたのほうが商売上手。'],
    remember: ['その宣言、前に一度だけ裏を見たよね。', 'さっきの嘘、覚えてる。今度はいくらで確かめよう。', '同じ声で言うんだ。前の伝票、捨てなくてよかった。'],
    pale: ['待って、それ……払うと一枚も残らない。', '一、二……あれ。もう一回だけ数えさせて。', '金のダイス、滑った。……大丈夫、落としてない。'],
    despair: ['ゼロ。何回数えてもゼロだ。', 'トレーって、空っぽだとこんなに広いんだね。', '……ああ、最後の一枚もそっちだ。俺が賭けたんだ。'],
    comeback: ['ちょっと、その椅子まだ空けないで。', '負けたまま鍵閉めるのは嫌。もう一局。', '帳尻を合わせる時間、まだあるでしょ。']
  };
  const wardrobe = {
    garments: ['緑のベスト', '白シャツ'], looks: ['緑のディーラーベスト', '白シャツと黒リボン', '白いさらし'],
    offers: [
      ['このベスト、十ドル。ポケットの金のダイスは別売り。……冗談、あれは売らない。','ベストと引き換えにもう一局。値札は十ドル。','制服に値段をつけたの、初めて。十ドルでどう？'],
      ['シャツ、十ドル。……待って、ボタンは自分で外す。','次の十枚、欲しい。……シャツなら釣り合う？','十ドルちょうどね。見積もりに時間かけすぎ。']
    ],
    lines: [
      ['ベスト、そこに掛けておいて。今度こそただの客。','袖まくりは残すよ。チップが数えやすいから。','この格好で卓にいるの、開店準備の時だけなんだけどね。'],
      ['さらしは仕事着の下にいつも巻いてる。……説明するほど顔が熱い。','はい、約束のシャツ。次はちゃんと俺の目を見て振って。','涼しいはずなのに。……ね、窓、開けていい？']
    ],
    toast: ['今日は俺が注ぐ。二杯ぶん、ちゃんと同じ高さ。……乾杯。','金のダイスは休憩。今度はグラスを持つ手を見てて。','この一杯だけは帳簿の外。あなたと俺のぶん。']
  };
  const soul = {
    offer: ['そのチップ全部と、俺が毎晩握ってたこのダイス。……その先も含めて、一投。', '帳簿はもう閉じた。今から賭けるのは俺の魂。付き合って。','ディーラーの口上、ここから先は習ってない。俺と、最後の一局を。'],
    playing: ['客席に座った理由、やっとわかった。振ろう。','指が止まったの、見えてるよね。もう隠さない。','ベルは鳴った。次はダイスの音だけ聞きたい。'],
    again: ['同じ席、同じ賭け。今度は息を吐いてから。','まだ帰してくれないんだ。……うれしい。','置いたものはそのまま。手だけ貸して、もう一投。'],
    show: ['ひとつ見せるね。さっきより近くでどうぞ。','ここまで来て、もう目は逸らせないね。','次の一個はどっちが先に見るかな。'],
    reroll: ['この目、返す。最後に自分で選びたい。','一度きり。指、震えてるな。','離した。……あなたも見てて。'],
    playerReroll: ['あなたが選び直した目だ。うん、覚えた。','今の音、二人にしか聞こえなかったね。','それで行く？　じゃ、俺の番。'],
    inviteClaim: ['二つは見えた。最後の一つ、あなたの声で聞かせて。','降りる席はもうないよ。それでも宣言する？','言い切るなら、俺の目を見て。'],
    tie: ['同じ。……二人そろって、ずいぶん頑固。','俺の魂、まだ卓の真ん中だね。','今の一投、忘れられそうにない。'],
    tieAgain: ['決まるまで何回でも。鍵は俺が持ってる。','そのまま。次こそ、このダイスを受け取って。','夜が明けたって、最後の一投は最後の一投。'],
    defeat: ['俺の負けだ。手、出してくれ。こいつは俺から渡したい。','初めてだよ。これを手放したいって思えたの。','手、出して。約束はちゃんと自分で渡す。'],
    spent: ['手のひら、軽いな。……もう少し、ここにいて。','ダイスはあなたの側。俺はこっち。ね、顔は見えるね。','帳簿に書けない負け方だった。きっと忘れない。'],
    champion: ['勝った。……ね、トレーは空でも、席まで返さなくていいよ。','ダイスが戻ってきた。もう回さなくても平気みたい。','これで閉店。鍵を回すとこまで、一緒に来る？']
  };
  // Measured on the square masters. Face rectangles use 0–1000, motion anchors use 0–1.
  const poses = {
    neutral:     { face: [421, 102, 615, 309], chest: [.48, .61, .60, .61] },
    loss:        { face: [423, 144, 679, 408], chest: [.42, .58, .52, .58] },
    win:         { face: [385, 87, 640, 345], chest: [.46, .58, .57, .56] },
    challenge:   { face: [365, 145, 615, 401], chest: [.50, .60, .61, .58] },
    comeback:    { face: [405, 170, 691, 457], chest: [.51, .63, .62, .61] },
    despair:     { face: [442, 230, 674, 444], chest: [.37, .55, .49, .55] },
    embarrassed: { face: [431, 160, 671, 425], chest: [.54, .62, .62, .61] },
    pale:        { face: [370, 132, 622, 402], chest: [.45, .60, .54, .61] },
    remember:    { face: [389, 76, 648, 337], chest: [.47, .63, .53, .61] },
    resolve:     { face: [385, 154, 640, 442], chest: [.44, .64, .60, .64] }
  };
  const portraits = {};
  for (const outfit of [0, 1, 2]) {
    for (const [mood, pose] of Object.entries(poses)) {
      const [lx, ly, rx, ry] = pose.chest;
      const motion = { chest: [[lx, ly, .065, .05], [rx, ry, .065, .05]] };
      if (mood === 'neutral') {
        const suffix = outfit === 0 ? '0' : '0' + outfit;
        motion.blink = {
          src: `./art/standing/blinks/blond-dealer-${suffix}.webp`,
          crop: [531 / 1254, 157 / 1254, 235 / 1254, 134 / 1254],
          eyes: [[.474, .196, .044, .019, -.37], [.568, .155, .032, .017, -.50]]
        };
      }
      portraits[`${outfit}/${mood}`] = { face: pose.face, motion };
    }
  }
  return { voices, wardrobe, soul, portraits, betAction, soulReroll, spentTitle: '金のダイス' };
})();
