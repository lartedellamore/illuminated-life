/* Illuminated Life · Christian Healing: words only.
   Nothing here touches the screen or the saved state. js/app.js draws the screen (More → Christian Healing).

   Two kinds of source stand side by side in every chapter, and they are never mixed:
   1. The Church: Scripture from the Douay-Rheims Bible (public domain; psalms carry both numberings),
      and Catechism paragraphs, paraphrased with their numbers so each claim can be checked.
   2. Research: peer-reviewed studies, each with its reference and DOI in IL.HEALING.studies.
      Every chapter says plainly how strong the evidence is, including where it is weak or where a trial found nothing.
   The four books are summarised from their publishers' descriptions and reviews, not quoted.
   This text was written for the app and awaits a priest's review, like the rest of it. */
(function () {
  "use strict";
  const IL = (window.IL = window.IL || {});

  IL.HEALING = {
    lede: "Christ is the physician of souls and bodies. He heals through his sacraments, through prayer, through other people, and through the doctors he has given. This room sets the Church's teaching beside what careful research has found, and says honestly where the two meet and where a study has nothing to say.",
    how: "Each chapter has two voices. The Church speaks about what healing is and where it comes from. Research can only count what can be counted: symptoms, years of life, how people fare. Where the evidence is strong it is said; where it is small, mixed, or a trial found nothing, that is said too. Grace is not a quantity, and no study measures it.",
    care: "This is formation, not medical or psychological care, and it is not a diagnosis. Never stop or delay a treatment because of anything written here. For illness of body or mind, see your doctor; for the wounds of the soul, a priest. The two do not compete.",

    /* The three stages follow the woman of Mark 5:25-34, as Fabio Rosini reads her: the truth told, the touch, the going in peace. */
    stages: [
      ["truth", "The truth told", "…came and fell down before him, and told him all the truth."],
      ["touch", "The touch", "If I shall touch but his garment, I shall be whole."],
      ["peace", "Go in peace", "Daughter, thy faith hath made thee whole: go in peace."]
    ],

    chapters: [
      { id: "physician", stage: "truth", title: "Christ, the physician",
        verse: ["They that are in health need not a physician, but they that are ill.", "Matthew 9:12"],
        text: "Healing begins with a person, not a method. In the Gospels the sick are not managed; they are seen, touched and called by name. The woman who had bled for twelve years had spent everything on remedies and was worse. What changed was not a better technique. She heard of Jesus, and she reached for him. Every later chapter in this room only unfolds that movement: hearing, reaching, being known, and going home whole.",
        verse2: ["And a woman who was under an issue of blood twelve years, and had suffered many things from many physicians; and had spent all that she had, and was nothing the better, but rather worse, when she had heard of Jesus, came in the crowd behind him, and touched his garment.", "Mark 5:25-27"],
        ccc: [["1421", "Christ, the physician of our souls and bodies, willed that his Church continue his work of healing and salvation, above all in the two sacraments of healing."], ["1503", "His compassion for the sick and his many healings are a sign that God has visited his people. He identifies himself with them: I was sick, and you visited me."], ["1505", "He did not heal all the sick. His healings were signs of the Kingdom and announced a deeper healing: the victory over sin and death."]],
        sci: [["A review in JAMA of the best studies from 2000 to 2022, weighed by a panel of clinicians and researchers, concluded that spirituality matters to many seriously ill patients and shapes their quality of life and their medical decisions, and that care should attend to it.", ["balboni2022"]]],
        strength: "A systematic review with expert consensus. It shows that faith matters in illness; it does not show that faith cures disease.",
        ask: "What have I spent myself on to get well, that has left me no better?" },

      { id: "truth", stage: "truth", title: "Tell the whole truth",
        verse: ["But the woman fearing and trembling, knowing what was done in her, came and fell down before him, and told him all the truth.", "Mark 5:33"],
        text: "She was already cured when Jesus stopped and asked who had touched him. He would not let her be healed in secret. A wound that is hidden is managed; a wound that is told can be healed. Fabio Rosini calls this first stage diagnosis: asking honest questions in the presence of the One who loves you, and letting him show the twisted ways you have learned to cope. The Church has a place for the whole truth to be spoken and met with mercy, which is Confession. A wise friend, a spiritual director and a good therapist are other rooms of the same house.",
        ccc: [["1455", "Even humanly speaking, confessing our sins frees us and makes reconciliation with others easier."], ["1468", "In those who receive the sacrament of Penance with a contrite heart, it is usually followed by peace and serenity of conscience."], ["1501", "Illness can lead to anguish, self-absorption, even despair and revolt against God. It can also make a person more mature and provoke a return to him."]],
        sci: [["Writing or speaking honestly about painful experiences has been tested in 146 randomised studies. Taken together they show a real benefit for health and mood, but a very small one.", ["frattaroli2006"]]],
        strength: "Many randomised studies, one small average effect. Telling the truth helps a little by itself; the Church never claimed the telling was the cure.",
        ask: "Who knows the whole truth about the thing that hurts me most?" },

      { id: "medicine", stage: "truth", title: "Pray, and give place to the physician",
        verse: ["Honour the physician for the need thou hast of him: for the most High hath created him. The most High hath created medicines out of the earth, and a wise man will not abhor them.", "Ecclesiasticus (Sirach) 38:1, 4"],
        text: "Scripture does not set prayer against medicine. The same chapter that says to pray says to call the doctor, for the Lord created him. A Catholic who refuses treatment in the name of faith has misread both. Prayer is not a technique for obtaining results, and God is not tested by trials. It is also why the Church forbids every attempt to master hidden powers, even for the sake of health: healing is asked for, never seized.",
        verse2: ["My son, in thy sickness neglect not thyself, but pray to the Lord, and he shall heal thee. […] and then give place to the physician. For the Lord created him: and let him not depart from thee, for his works are necessary.", "Ecclesiasticus (Sirach) 38:9, 11-12"],
        ccc: [["2288", "Life and physical health are precious gifts entrusted to us by God. We must take reasonable care of them."], ["2289", "The Church rejects a cult of the body that sacrifices everything to physical perfection."], ["159", "Faith and reason cannot truly contradict each other. Honest scientific research never conflicts with the faith."], ["2117", "Magic and sorcery, by which one tries to tame hidden powers, are gravely contrary to religion, even when the aim is to restore health."]],
        sci: [["In the largest trial of its kind, 1,802 heart-surgery patients in six hospitals were prayed for, or not, by strangers. The prayer made no measurable difference to complications. Patients who knew for certain that they were being prayed for did slightly worse.", ["benson2006"]],
          ["A Cochrane review of ten trials with 7,646 patients found no clear effect of such distant intercessory prayer on recovery or death.", ["roberts2009"]]],
        strength: "Randomised trials, and they found no effect. This says nothing about whether God hears prayer. It does say that prayer is no substitute for treatment, which the Church never taught it was.",
        ask: "Is there a doctor's appointment, a medicine or a test I am avoiding, and calling it trust?" },

      { id: "loved", stage: "touch", title: "Loved first",
        verse: ["Let us therefore love God: because God first hath loved us.", "1 John 4:19"],
        text: "Much that looks like illness of the heart is worth held hostage: I will be acceptable when I am thinner, calmer, more successful, less needy. The Gospel reverses the order. You are loved before you improve, and you improve because you are loved. Jesús María Silva Castignani builds his book on this point: the source of a healthy love of self is not achievement or the approval of others, but the love with which God already loves you. Contempt for yourself and inflation of yourself are the same wound facing two ways. The cure for both is the truth: seen entirely, and wanted.",
        ccc: [["357", "Made in the image of God, each human being has the dignity of a person: not something, but someone."], ["604", "God's love for us comes before any merit of ours."], ["1700", "The dignity of the human person is rooted in being created in the image and likeness of God."]],
        sci: [["Across 14 studies, people who treat themselves with more compassion report markedly fewer symptoms of depression, anxiety and stress.", ["macbeth2012"]]],
        strength: "A strong association, but these are surveys taken at one moment: they cannot show which causes which. Self-compassion in psychology is also not the same thing as being loved by God; it is a neighbouring finding, not a proof.",
        ask: "How do I finish the sentence: I will be acceptable when…?" },

      { id: "forgive", stage: "touch", title: "Forgive from the heart",
        verse: ["And be ye kind one to another: merciful, forgiving one another, even as God hath forgiven you in Christ.", "Ephesians 4:32"],
        text: "Forgiveness is a decision before it is a feeling, and the Catechism is realistic about this: it is not in our power to stop feeling an offence or to forget it. What we can do is hand the wound to the Holy Spirit, who turns the hurt into intercession. Forgiving is not excusing, not forgetting, and not returning to someone who is still harming you. Reconciliation needs two people and safety; forgiveness needs only one. It is also the best-tested practice in this room. One studied path has five steps: recall the hurt honestly, try to understand the one who hurt you, give forgiveness as an undeserved gift, commit to it, and hold on to it when the anger returns.",
        verse2: ["Lord, how often shall my brother offend against me, and I forgive him? till seven times? Jesus saith to him: I say not to thee, till seven times; but till seventy times seven times.", "Matthew 18:21-22"],
        ccc: [["2843", "We cannot simply stop feeling or forget an offence. But the heart that offers itself to the Holy Spirit turns injury into compassion and purifies the memory, changing the hurt into intercession."], ["2844", "Christian prayer reaches as far as the forgiveness of enemies."]],
        sci: [["In a randomised trial with 4,598 people in five countries, a self-guided forgiveness workbook of a few hours reduced unforgiveness and also lowered symptoms of depression and anxiety.", ["ho2024"]],
          ["A meta-analysis of 54 studies of forgiveness programmes found the same pattern: more forgiveness, more hope, less depression and anxiety, and more benefit the more time people gave it.", ["wade2014"]]],
        strength: "Randomised trials and a meta-analysis. The effects on mood are modest but consistent. This is the strongest evidence in this room.",
        ask: "Whose name still tightens my chest? Can I pray one sentence for them today?" },

      { id: "sacraments", stage: "touch", title: "The sacraments of healing",
        verse: ["Is any man sick among you? Let him bring in the priests of the church and let them pray over him, anointing him with oil in the name of the Lord. And the prayer of faith shall save the sick man. And the Lord shall raise him up: and if he be in sins, they shall be forgiven him.", "James 5:14-15"],
        text: "The Church calls two sacraments by this name: Penance and the Anointing of the Sick. In them Christ himself acts, as surely as when the woman touched his garment. The Anointing is not only for the dying. It is for anyone whose health is seriously threatened by illness or old age, and it can be received again. Its first gift is strength, peace and courage. Every Catholic may also simply pray for healing, alone or with others; the Church only asks that such prayer be sober, free of spectacle, and never confused with the liturgy.",
        ccc: [["1420", "We carry the new life of Christ in earthen vessels. It can be weakened by suffering and illness, and even lost by sin."], ["1514", "The Anointing of the Sick is not only for those at the point of death. As soon as someone begins to be in danger from sickness or old age, the fitting time has come."], ["1520", "Its first grace is strengthening, peace and courage to face the difficulties of serious illness or old age."], ["1508", "The Holy Spirit gives some a special charism of healing. Yet even the most intense prayers do not always obtain the healing of every illness."]],
        law: "Congregation for the Doctrine of the Faith, Instruction on Prayers for Healing (2000), article 1: every member of the faithful may pray to God for healing.",
        sci: [],
        strength: "No study measures sacramental grace, and none should pretend to. What the sacraments give is received in faith. This chapter stands on the Church's word alone.",
        ask: "When did I last go to Confession? Is there someone ill I should help to ask for the Anointing?" },

      { id: "heart", stage: "touch", title: "Educate the heart",
        verse: ["With all watchfulness keep thy heart, because life issueth out from it.", "Proverbs 4:23"],
        text: "Feelings are not weather that simply happens to you. Every small choice trains what you will find attractive tomorrow: what you look at, linger on, return to. Amedeo Cencini, a priest and psychotherapist, calls this evangelising your sensibility: slowly acquiring the way Christ himself feels, so that the good becomes not only a duty but a desire. He argues that we decide well only with a heart that has been formed, which is why discernment begins long before the decision. The Catechism says the same in its own words: feelings are neither good nor bad in themselves, and holiness means that even they are drawn toward the good.",
        verse2: ["For let this mind be in you, which was also in Christ Jesus.", "Philippians 2:5"],
        ccc: [["1767", "In themselves the passions are neither good nor evil. They become so as far as reason and will take them up."], ["1768", "Strong feelings do not decide a person's morality or holiness."], ["1770", "Moral perfection means being moved toward the good not by the will alone, but by the feelings as well."]],
        sci: [["In a pilot trial with 132 people who had major depression and a chronic illness, cognitive behavioural therapy that drew on the patient's own faith worked about as well as the standard form. Therapy works on exactly this ground: thoughts, attention and habits that shape feeling.", ["koenig2015"]]],
        strength: "One small randomised pilot trial. It shows that faith and good therapy can work together, not that one replaces the other.",
        ask: "What drew me today, and what bored me? What is that training my heart to want?" },

      { id: "together", stage: "peace", title: "Not alone",
        verse: ["It is better therefore that two should be together, than one: for they have the advantage of their society. If one fall he shall be supported by the other: woe to him that is alone, for when he falleth, he hath none to lift him up.", "Ecclesiastes 4:9-10"],
        text: "Jesus sent the woman back into her town as a daughter, not as a case. Healing that stays private withers. The body of Christ is where it is kept: the Sunday assembly, the friend who asks the second question, the sick person you visit. The research here is among the most solid we have, and it agrees with the oldest Christian habit. Showing up, week after week, among people who know your name, is not an optional extra to a healthy life.",
        verse2: ["Bear ye one another's burdens: and so you shall fulfil the law of Christ.", "Galatians 6:2"],
        ccc: [["1879", "The human person needs to live in society. It is a requirement of our nature, not an addition to it."], ["2447", "Visiting the sick is one of the corporal works of mercy."]],
        sci: [["Across 148 studies with 308,849 people, those with stronger relationships were about 50% more likely to be alive at follow-up. The authors compare the size of this to well-known risks such as smoking.", ["holt2010"]],
          ["Among 74,534 women followed for sixteen years, those who attended religious services more than once a week had a 33% lower risk of dying than those who never attended, after other factors were accounted for.", ["li2016"]],
          ["For mental health the picture is more modest: across 48 studies that followed people over time, religion and spirituality had a positive but small effect.", ["garssen2021"]]],
        strength: "Large studies that follow people for years. They show a strong link, not proof of cause, and they come mostly from Western and Christian populations.",
        ask: "Who would notice if I did not come? Whom would I notice?" },

      { id: "salt", stage: "peace", title: "Salt, not honey",
        verse: ["You are the salt of the earth.", "Matthew 5:13"],
        text: "Luigi Maria Epicoco takes his title from Bernanos: Christians were called the salt of the earth, not its honey. Salt stings a wound and keeps it from rotting. A faith that only soothes is not yet healing you. The same sobriety applies to spiritual practices. Give thanks in all things, because it is true and it is commanded, not because it works as a remedy. And when the darkness is an illness, treat it as one. Epicoco roots the whole life of faith in Baptism and its three gifts, faith, hope and charity: capacities to be exercised, not moods to wait for.",
        verse2: ["In all things give thanks for this is the will of God in Christ Jesus concerning you all.", "1 Thessalonians 5:18"],
        ccc: [["2638", "Every event and every need can become an offering of thanksgiving."], ["1266", "Baptism gives the grace to believe in God, to hope in him and to love him, through the theological virtues."], ["1813", "Faith, hope and charity are the foundation of the Christian moral life. God pours them into the soul."]],
        sci: [["In 27 trials with 3,675 people, gratitude exercises such as listing three good things lowered symptoms of depression and anxiety only a little. The authors advise proven treatments for those conditions.", ["cregg2021"]]],
        strength: "A meta-analysis of randomised trials, with a small effect. Gratitude is good for its own sake. It is not a treatment for depression or anxiety.",
        ask: "Where is my faith only sweet? What true thing have I been avoiding because it stings?" },

      { id: "notyet", stage: "peace", title: "When healing does not come",
        verse: ["My grace is sufficient for thee: for power is made perfect in infirmity.", "2 Corinthians 12:9"],
        text: "Jesus did not heal everyone, and Paul was not healed of what he begged three times to lose. To say otherwise is cruel to the sick, who are then told their faith was too small. The Church says something harder and kinder: suffering united to Christ is not wasted, and the one who suffers is not abandoned. That does not mean pretending. The psalms argue with God, and so may you. What harms is not the struggle but carrying it alone: the hidden belief that God is punishing you or has left. Say it aloud to a priest or a chaplain. Go in peace was spoken to a woman who went home to the same town and the same life. Health is not an escape from your life. It is a new way of living it.",
        verse2: ["Why art thou cast down, O my soul? and why dost thou disquiet me? Hope thou in God, for I will still give praise to him: the salvation of my countenance, and my God.", "Psalm 41:12 (42:11)"],
        ccc: [["1505", "Christ did not heal all the sick. By his Passion and death he gave suffering a new meaning: it can unite us to him."], ["1508", "Even the most intense prayers do not always obtain healing. Paul had to learn that grace is sufficient."], ["1521", "In the Anointing the sick person receives the strength to be united more closely to the Passion of Christ."]],
        law: "St John Paul II, apostolic letter Salvifici Doloris (1984), on the Christian meaning of human suffering.",
        sci: [["Among nearly 600 elderly hospital patients, those who felt punished or abandoned by God had a higher risk of dying over the next two years than those who did not.", ["pargament2001"]]],
        strength: "One study that followed patients for two years. It suggests that unspoken spiritual struggle is a burden on the body too, and a reason to seek a priest or chaplain, not a reason to feel guilty for struggling.",
        ask: "What am I angry with God about? Have I told him, and one other person?" }
    ],

    prayer: "Lord Jesus, physician of souls and bodies, I come behind you in the crowd. You know what I have spent, and how long. Let me touch the hem of your garment. Bless those who care for me, and the hands of every doctor and nurse. Heal what can be healed, give me grace for what remains, and do not let me hide from you. Say to me also: go in peace. Amen.",

    /* A weekly look at the wounds, not the sins. The Examen proper lives in the Diary. */
    examen: [
      "Where did I lose life this week: energy, peace, the will to love?",
      "What did I reach for to feel better? Did it help, or cost me more?",
      "Is there a truth I have not yet told God, a priest, a doctor, or a friend?",
      "Whom have I not forgiven? Whose forgiveness have I not asked?",
      "Did I take reasonable care of my body: sleep, food, movement, medicine?",
      "Who carried me this week, and whom did I carry?",
      "Where did I see the Lord at work, even in what was not healed?"
    ],

    saints: [
      ["St Luke", "The most dear physician (Colossians 4:14), and the evangelist who tells most tenderly of the sick."],
      ["Sts Cosmas and Damian", "Brothers and physicians of the early Church who, by tradition, treated the sick without payment."],
      ["St John of God", "Founded a hospital in Granada where the poor and the mentally ill were treated as persons."],
      ["St Camillus de Lellis", "A former soldier who founded an order to serve the sick. Patron of the sick, of nurses and of hospitals."],
      ["St Dymphna", "Invoked by those who suffer in mind. Her town of Geel has welcomed the mentally ill into family homes for centuries."],
      ["St Giuseppe Moscati", "A physician and researcher of Naples who treated the poor without charge. Canonised in 1987."]
    ],

    /* The four books this room leans on. Summarised from publishers' descriptions and reviews; read them for themselves. */
    books: [
      ["Fabio Rosini", "L'arte di guarire. L'emorroissa e il sentiero della vita sana", "San Paolo, 2020. In Spanish: El arte de la vida sana (Paulinas, 2022).", "The woman of Mark 5 as a path in three stages: diagnosis, healing, and a healthy life that lasts."],
      ["Luigi Maria Epicoco", "Sale, non miele. Per una fede che brucia", "San Paolo, 2017. In English: Salt, Not Honey.", "Against a sweetened faith. The Christian life as Baptism at work in faith, hope and charity."],
      ["Amedeo Cencini", "Dall'aurora io ti cerco. Evangelizzare la sensibilità per imparare a discernere", "San Paolo, 2018. In Spanish: Desde la aurora te busco.", "Discernment depends on a formed sensibility: senses, feelings and desires educated toward Christ's own."],
      ["Jesús María Silva Castignani", "Te amarás a ti mismo como Dios te ama. La fuente de la autoestima", "Palabra, 2021.", "A healthy love of self has its source in being loved by God, approached both psychologically and spiritually."]
    ],

    church: [
      ["Catechism of the Catholic Church", "Paragraphs 1420-1532 on the sacraments of healing; 2288-2291 on respect for health.", "https://www.vatican.va/archive/ENG0015/_INDEX.HTM"],
      ["Congregation for the Doctrine of the Faith, Instruction on Prayers for Healing", "14 September 2000.", "https://www.vatican.va/roman_curia/congregations/cfaith/documents/rc_con_cfaith_doc_20001123_istruzione_en.html"],
      ["St John Paul II, Salvifici Doloris", "Apostolic letter on the Christian meaning of human suffering, 11 February 1984.", "https://www.vatican.va/content/john-paul-ii/en/apost_letters/1984/documents/hf_jp-ii_apl_11021984_salvifici-doloris.html"]
    ],

    /* id, short name shown beside a claim, full reference, DOI link. */
    studies: [
      { id: "balboni2022", short: "Balboni et al., JAMA 2022", ref: "Balboni TA, VanderWeele TJ, Doan-Soares SD, et al. Spirituality in Serious Illness and Health. JAMA. 2022;328(2):184-197.", url: "https://doi.org/10.1001/jama.2022.11086" },
      { id: "benson2006", short: "Benson et al., 2006", ref: "Benson H, Dusek JA, Sherwood JB, et al. Study of the Therapeutic Effects of Intercessory Prayer (STEP) in cardiac bypass patients: a multicenter randomized trial of uncertainty and certainty of receiving intercessory prayer. American Heart Journal. 2006;151(4):934-942.", url: "https://doi.org/10.1016/j.ahj.2005.05.028" },
      { id: "cregg2021", short: "Cregg and Cheavens, 2021", ref: "Cregg DR, Cheavens JS. Gratitude Interventions: Effective Self-help? A Meta-analysis of the Impact on Symptoms of Depression and Anxiety. Journal of Happiness Studies. 2021;22:413-445.", url: "https://doi.org/10.1007/s10902-020-00236-6" },
      { id: "frattaroli2006", short: "Frattaroli, 2006", ref: "Frattaroli J. Experimental disclosure and its moderators: a meta-analysis. Psychological Bulletin. 2006;132(6):823-865.", url: "https://doi.org/10.1037/0033-2909.132.6.823" },
      { id: "garssen2021", short: "Garssen et al., 2021", ref: "Garssen B, Visser A, Pool G. Does Spirituality or Religion Positively Affect Mental Health? Meta-analysis of Longitudinal Studies. International Journal for the Psychology of Religion. 2021;31(1):4-20.", url: "https://doi.org/10.1080/10508619.2020.1729570" },
      { id: "ho2024", short: "Ho et al., 2024", ref: "Ho MY, Worthington EL, Cowden RG, et al. International REACH forgiveness intervention: a multisite randomised controlled trial. BMJ Public Health. 2024;2:e000072.", url: "https://doi.org/10.1136/bmjph-2023-000072" },
      { id: "holt2010", short: "Holt-Lunstad et al., 2010", ref: "Holt-Lunstad J, Smith TB, Layton JB. Social Relationships and Mortality Risk: A Meta-analytic Review. PLoS Medicine. 2010;7(7):e1000316.", url: "https://doi.org/10.1371/journal.pmed.1000316" },
      { id: "koenig2015", short: "Koenig et al., 2015", ref: "Koenig HG, Pearce MJ, Nelson B, et al. Religious vs. conventional cognitive behavioral therapy for major depression in persons with chronic medical illness: a pilot randomized trial. Journal of Nervous and Mental Disease. 2015;203(4):243-251.", url: "https://doi.org/10.1097/NMD.0000000000000273" },
      { id: "li2016", short: "Li et al., 2016", ref: "Li S, Stampfer MJ, Williams DR, VanderWeele TJ. Association of Religious Service Attendance With Mortality Among Women. JAMA Internal Medicine. 2016;176(6):777-785.", url: "https://doi.org/10.1001/jamainternmed.2016.1615" },
      { id: "macbeth2012", short: "MacBeth and Gumley, 2012", ref: "MacBeth A, Gumley A. Exploring compassion: a meta-analysis of the association between self-compassion and psychopathology. Clinical Psychology Review. 2012;32(6):545-552.", url: "https://doi.org/10.1016/j.cpr.2012.06.003" },
      { id: "pargament2001", short: "Pargament et al., 2001", ref: "Pargament KI, Koenig HG, Tarakeshwar N, Hahn J. Religious struggle as a predictor of mortality among medically ill elderly patients: a 2-year longitudinal study. Archives of Internal Medicine. 2001;161(15):1881-1885.", url: "https://doi.org/10.1001/archinte.161.15.1881" },
      { id: "roberts2009", short: "Roberts et al., Cochrane 2009", ref: "Roberts L, Ahmed I, Davison A. Intercessory prayer for the alleviation of ill health. Cochrane Database of Systematic Reviews. 2009;(2):CD000368.", url: "https://doi.org/10.1002/14651858.CD000368.pub3" },
      { id: "wade2014", short: "Wade et al., 2014", ref: "Wade NG, Hoyt WT, Kidwell JEM, Worthington EL. Efficacy of psychotherapeutic interventions to promote forgiveness: a meta-analysis. Journal of Consulting and Clinical Psychology. 2014;82(1):154-170.", url: "https://doi.org/10.1037/a0035268" }
    ],

    note: "Catechism paragraphs are summarised, not quoted; read them in full to check. Study findings are given in plain words; follow the link to read the study itself. Research moves: these were checked in December 2026."
  };
})();
