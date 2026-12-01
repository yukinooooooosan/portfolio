// Add a profile to this list to make a rival selectable in the lobby and debug menu.
const characters = (() => {
  function originalArt(id) {
    return {
      soulOffer: `./art/${id}-soul-offer-v2.webp`,
      soulBattle: `./art/soul/${id}-soul-allin-v3.webp`,
      toast: `./art/${id}-reward2.webp`,
      spent: `./art/${id}-reward1.webp`,
      bust: `./art/${id}-reward-bust.webp`,
      bustWide: `./art/wide/${id}-reward-bust.webp`,
      finalBust: `./art/${id}-reward-bust-bikini.webp`,
      finalBustWide: `./art/wide/${id}-reward-bust-bikini.webp`
    };
  }

  const profiles = [
    {
      id: 'kohaku', name: 'こはく', displayName: 'Kohaku', patient: false,
      intro: 'あんた、最後まで座ってられる？', fullPortraitSet: true,
      art: originalArt('kohaku'), soulAccent: '#682a1d'
    },
    {
      id: 'suzu', name: 'すず', displayName: 'Suzu', patient: true,
      intro: 'その目、覚えておきますね。', fullPortraitSet: true,
      art: originalArt('suzu'), soulAccent: '#3e2861', linkedMotion: true
    },
    {
      id: 'blond-dealer', name: 'りつ', displayName: 'Ritsu', patient: true,
      intro: 'あと一卓だけ。今夜は俺も、こっちの席。', fullPortraitSet: true,
      art: originalArt('blond-dealer'), soulAccent: '#235949', chestMotion: false,
      ...ritsu
    }
  ];

  // Shared lines let a new rival play a complete match while their script is being written.
  const voices = {
    lobby: ['一局、お願いします。'], greet: ['最初の目を選びましょう。'],
    inviteShow: ['もうひとつ見せますか？'], inviteClaim: ['三つ目も同じ目だと宣言しますか？'],
    show: ['もう一個、公開します。'], reroll: ['ここは振り直します。'], hide: ['残りは伏せます。'],
    rerollAgainstPair: ['同じ目が二つ見えましたね。こちらは振り直します。'], showAgainstPair: ['こちらはそのまま公開します。'],
    hearClaim: ['あなたがトリプルを宣言しましたね。'],
    rerollPair: ['また{face}。二つ揃いました。'], rerollHigh: ['{face}、いい目ですね。'],
    rerollLow: ['{face}ですか。これで行きます。'], rerollOther: ['{face}が出ました。'], checkBack: ['私もチェック。手を開きましょう。'],
    claim: ['三つとも同じ目です。'], check: ['チェック。'], bet2: ['２枚、賭けます。'],
    bet4: ['４枚で勝負。'], raise: ['レイズします。'], allin: ['残り全部です。'],
    call: ['コール。'], fold: ['降ります。'], foldWin: ['では、チップをいただきます。'],
    exposeTrue: ['三つ揃っていました。'], exposeBluff: ['最後は{lastDie}。ブラフでした。'],
    fooledByBluff: ['最後は{lastDie}でしたか。……してやられました。'], sawTrueClaim: ['本当に三つ揃っていたんですね。'],
    bothClaim: ['お互い宣言しましたね。次はベットです。'],
    win: ['この局は私の勝ちですね。'], tie: ['引き分けですね。'], loss: ['今回は負けました。'],
    bluff: ['読まれましたか。'], champion: ['最後までありがとうございました。'],
    faceRaise: ['上げてきましたね。'], remember: ['その賭け方、覚えていますよ。'],
    pale: ['残りはこれだけ……。'], despair: ['チップが尽きました。'], comeback: ['次こそ取り返します。']
  };
  const soul = {
    offer: ['最後に、魂を賭けてもう一局。'], playing: ['さあ、振りましょう。'],
    again: ['もう一投です。'], show: ['この目を公開します。'], reroll: ['振り直します。'],
    playerReroll: ['振り直した目を見せてください。'],
    tie: voices.tie, tieAgain: ['まだ決まりませんね。'], defeat: voices.loss,
    spent: ['これで、本当に決着ですね。'], champion: voices.champion
  };
  const wardrobe = {
    garments: ['上着', 'シャツ'], looks: ['通常衣装', '第２衣装', '最終衣装'],
    offers: [['この一着、10ドルでいかがですか？'], ['もう一着、10ドルでいかがですか？']],
    lines: [['約束の一着です。次の局を始めましょう。'], ['受け取ってください。もう一局です。']],
    toast: ['あなたの勝利に、乾杯。']
  };

  return profiles.map(profile => {
    const id = profile.id;
    return {
      ...profile, displayName: profile.displayName ?? profile.name,
      art: profile.art ?? {},
      voices: { ...voices, ...characterDialogue.voices[id], ...profile.voices },
      soul: { ...soul, ...characterDialogue.soul[id], ...profile.soul },
      wardrobe: { ...wardrobe, ...characterDialogue.wardrobe[id], ...profile.wardrobe }
    };
  });
})();
