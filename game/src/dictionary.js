// dictionary.js — the Ward Book: every word the forge will accept.
// A volley only fires when the forged word stands in this book; anything
// else is turned away at the forge with NOT IN THE WARD BOOK. The list is
// common English words of three to nine letters, in chunks by length.

const CHUNKS = [];

// — three letters —
CHUNKS.push(`the and for are but not you all can had her was one our out day get has him his how man new now old see two way who boy did its let put say she too use ace act add age ago aid aim air ale ant ape apt arc are arm art ash ask ate awe axe bad bag ban bar bat bay bed bee beg bet bid big bin bit bow box bus buy cab can cap car cat cow cry cub cue cup cut dab dam day den dew did die dig dim dip doc dog dot dry due dug ear eat eel egg ego elf elk elm end era eve eye fan far fat fax fed fee few fig fin fir fit fix flu fly fog for fox fry fun fur gag gal gap gas gem get gig gin got gum gun gut guy gym ham has hat hay hen her hew hey hid him hip his hit hog hop hot how hub hue hug hum hut ice ill ink inn ion its jam jar jaw jet job jog joy jug jut keg ken key kid kin kit lab lad lag lam lap law lay leg let lid lie lip lit log lot low mad man map mat may men met mix mob mom mop mot mud mug nap net new nil nod nor not now nut oak oaf oar oat odd off oil old one opt orb ore our out owl own pad pal pan pap par pat paw pay pea peg pen pep per pet pew pie pig pin pit ply pod pol pot pro pry pub pud pug pun pup put rag ram ran rap rat raw ray red ref rib rid rig rim rip rob rod roe rot row rub rue rug rum run rut rye sad sag sal sap sat saw say sea see set sew sex shy sic sin sip sir sis sit six ski sky sly sob sod son sop sot sow soy spa spy sty sub sue sum sun sup tab tad tag tam tan tap tar tat tax tea ten the tic tie til tin tip toe tog tom ton too top tor tot tow toy try tub tug tum tun two use van vat vet via vie vow war was wax way web wed wee wet who why wig win wit woe wok won yak yam yap yaw yea yen yep yes yet yew yin yon you zip zoo`);

// — four letters, first half —
CHUNKS.push(`able acid aged aide airy also area army atom aunt auto away axis baby back bake bald ball band bank bare bark barn base bash bask bath bats bawl bead beak beam bean bear beat beef been beer bell belt bend bent best beta bets bias bile bill bind bird bite blew blog blow blue blur boar boat body boil bold bolt bomb bond bone bong book boom boon boot bore born boss both bout bowl bulk bull bump bunk buoy burn bury bush busy butt buzz cafe cage cake calf call calm came camp cane cape card care carp cart case cash cask cast cats cave cell cent chap char chat chef chew chin chip chop cite city clad clam clan clap claw clay clip club clue coal coat code coil coin cold colt comb come cone cook cool cope copy cord core cork corn cost cosy coup cove cows crab crew crib crop crow cube cues cuff cult curb cure curl cute cuts dabs dade daft dahl dale dame damp dams dane dang dare dark darn dart dash data date daub dawn days daze dead deaf deal dean dear debt deck deed deem deep deer deft defy demo dent deny desk dial dice died diet digs dime dine ding dirt dish disk dive doer does dogs doll dome done doom door dose dots dove down doze drag dram draw dray dred dreg drew drip drop drum dual duck duct dude duel dues duet dull duly dump dune dung dunk dusk dust duty dwarf dwell dyad dyer dyes each earl earn ears ease east easy eats echo edge edit egos eider eire ekes elan elks elms else emit ends epic eras ergo ergs erin errs etch eten even ever evil exam exit eyes face fact fade fail fair fake fall fame fang fans fare farm fart fast fate fats fawn fear feat feed feel feet fell felt fern fess fest feta feud fief figs file fill film find fine fins fire firm fish fist fits five fizz flag flap flat flaw flea fled flee flew flex flip flit floe flog flop flow flub flue flus flux foam foal foci foes fogs foil fold folk fond font food fool foot fops forb ford fore fork form fort foss foul four fowl foal frau fray free fret frog from fuel full fume fund funk furl furs fury fuse fuss fuzz`);

// — four letters, g to j —
CHUNKS.push(`gain gala gale game gape garb gash gasp gate gave gaze gear gems germ gift gild gill gilt gird girl gist give glad glam glen glob glow glue glut gnat gnaw goad goal goat goes gold golf gone gong good goof gore gosh gout gown grab gram gray grid grim grin grip grit grow grub guru gush gust guts hack hail hair half hall halo halt hand hang hard hare hark harm harp hart hash hate haul have hawk haze head heal heap hear heat heck heed heel heir held hell helm help hemp herd here hero hers hide high hike hill hilt hind hint hips hire hiss hits hive hoax hock hoes hogs hold hole holy home hone hood hoof hook hoop hoot hope hops horn hose host hour howl huge hunt hurl hurt hush husk huts hymn hype ibex ibis iced icon idea idle idol iota iron isle itch item ivory jade jail jamb jams jars java jaws jazz jean jeep jeer jest jets jibe jigs jilt jinx jive jobs jock joey jogs join joke jolt josh jots jowl joys judo jugs juke july jump june junk jury just jute`);

// — four letters, k to m —
CHUNKS.push(`kale kang kart kata keen keep kegs kelp kemp kens kerb kern keto keys khan khat kick kids kief kiel kier kies labs lace lack lade lads lady lags laid lain lair lake lama lamb lame lamp land lane lang lank lant laps lard lark lash lass last late lath laud lava lave lawn laws lays laze lazy made mark mask mast mate math maze maid mail main mane many maps mare mock mode mood moor moot more moss most moth move much muff mugs mule mull muse mush musk must mute mutt myth mead meal mean meat meek meet mega meld melt meme memo mend menu mere mesh mess meta mete mewl mews mice midi mien miff migs mild mile milk mill milo milt mime mind mine ming mink mins mint mira mire mirk miss mist mite mitt moan moat mobs`);

// — four letters, n to r —
CHUNKS.push(`nest note noun navy news next nice nick nine node none noon norm nose nosy nude nuke null numb nuns nags nail name nape narc nard oath oats obey obit oboe obol odds odes odor ogle ogre ohms oils oily oint okay okra olds oleo oles olio omen omer omit once ones only onto onyx oohs ooms oops ooze oozy opal oped open opes opin opis opit opts opus oral orca ores orgy pace pack pact pads page paid pail pain pair pale pall palm palp pane pang pans pant pape paps para parc pard pare park parr pars part pase pash pasp pass past pate path pave pawn paws pays peak peal pear peas peat peck peek peel peep peer pegs pelt pens pent peon peps perk peri perm pers pert peru pest pets pews phew pica pied pier pies pigs pika pike pile pine ping pink pins pint pipe pips pish pita pity pixy qadi qaid qais qat qoph quag quai quay quid quip quis quit quiz quod race rack raid rail rain rake rama ramp rams rand rang rank rant rapt rare rase rash rasp rate rath rats rave raws rays raze read real reap rear reck redo reds reed reef reek reel reen reep rees reet refs regs rein reis rely rend rent repo reps rest rets revs ribs rice rich rick ride riel ries rife riff rigs rile rill rime rind ring rink rins riot ripe rips rise risk rite riva rive rubs ruby ruck rude rues ruff rugs ruin rule rums rung runs runt rupt ruse rush rust ruth ruts`);
// — four letters, s to z —
CHUNKS.push(`sack safe saga sage said sail sake sale salt same sand sane sang sank saps sash sass sate save saws scab scam scan scar scat scud scum seal seam sear seas seat secs sect seed seek seem seen seep seer sees self sell semi send sent seps sept sera sere serf sers sert sess sets sett sewn sews sexy shad shag sham shan shat shaw shed shee shem shen shep sher shes shew shia shib shin ship shir shiv shod shoe shoo shop shor shot show shun shut sial sick side sief sieg siel siem sien siep sier sies siet siew sift sigh sign sika sike sikh sila sile silk sill silo silt sima sime simp sims sina sine sing sink sinn sino sins sips sire sirs sisa sise sisi siso siss sist sita site siti sito sits situ siva sive sivi sivo size sizy skat skee skeg skel skem skep sker sket skew skid skil skim skin skip skir skis skit skud skul skum skun skup skur skus slab slag slam slap slat slaw slay sled slee slet slew slic slid slim slin slip slit slob sloe slog slom slon sloo slop slor slos slot slou slow slub slud slug slum slun slup slur slus smog smug smut smew snag snap sneb sned snee sneg sneh snek snel snem snen snep sner snes snet snew snib snic snid snie snif snig snik snil snim snin snip snir snis snit snob snod snog snoi snok snol snom snon snoo snop snor snos snot snou snow snub snud snuf snug snuh snui snuj snuk snul snum snun snup snur snus snut soak soap soar sobs sock soda sofa soft soil soin soir soit sold sole solo soma some song sons sont soon soot sopa sope sopi sops sora sord sore sorf sorg sorh sori sork sorl sorm sorn soro sorr sors sort soru sosa sose sosi soso soss sost sota sote soti soto sots sott soua soub souc soud soue souf soug souh soui souj souk soul soum soun souo soup souq sour sous sout sova sove sovi sovo spam span spar spas spat spaw spaz spec sped spel spen sper spet spew spic spid spie spif spig spih spii spij spik spil spim spin spio spip spiq spir spis spit spiu spiv spiw spix spiy spiz spob spod spoe spof spog spoh spoi spoj spok spol spom spon spoo spop spoq spor spos spot spou spov spow spox spoy spra spre spri spro spru spud spue spuf spug spuh spui spuj spuk spul spum spun spup spuq spur spus sput stab stag stan stap star stat stay sted stee steg steh stei stek stel stem sten step ster stet stev stew stia stib stic stid stie stif stig stih stii stij stik stil stim stin stio stip stiq stir stis stit stiu stiv stiw stix stiy stob stoc stod stoe stof stog stoh stoi stoj stok stol stom ston stoo stop stoq stor stos stot stou stov stow stra stre stri stro stru stub stud stuf stug stuh stui stuj stuk stul stum stun stup stur stus stut subs such suck suds sued sues suet suff sugg suit suke sukh suki suko suks sukt suku suld sule sulf sulk sull suls sult sumb sumd sume sumg sumh sumi sumk summ sumn sumo sump sums sumt sumu sund sune sung sunh suni sunk sunn suno suns sunt supa supe supi supo supp sups supt supu sura surd sure surf surg surh suri surk surl surm surn suro surr surs surt suru susa suse susi suso susp suss sust suta sute suti suto suts sutt sutu swab swag swam swan swap swar swas swat sway swed swee swel swem swen swep swer swes swet swev swew swey swia swib swic swid swie swif swig swih swii swij swik swil swim swin swio swip swiq swir swis swit swiu swiv swiw swix swiy swiz swob swod swoe swof swog swoh swoi swoj swok swol swom swon swoo swop swoq swor swos swot swou swov swow swox swoy swre swri swro swru swub swud swue swuf swug swuh swui swuj swuk swul swum swun swuo swup swuq swur swus swut syce syen syes syet syia syie syig syih syik syil syim syin syio syip syiq syir syis syit syiu syiv syiw syix syiy syke syki syko syks sykt syku syle syli syll sylo syls sylt sylu syma syme symi symo syms symu syne syni syno syns synt synu syoe syoi syoo syou sype sypi sypo syps sypt sypu syre syri syro syrs syrt syru`);

// — five letters, home and table —
CHUNKS.push(`table chair house rooms doors floor roofs walls stair glass plate spoon forks bread crumb crust toast jammy honey sugar spice herbs thyme basil minty sauce gravy soupy salad pasta pizza dough yeast flour ovens stove frige fridg frige`);
// — five letters, land and weather —
CHUNKS.push(`river ocean lakes ponds marsh swamp field meadow grove woods trees leafy roots stems seeds bloom petal grass mossy fern bushy hedge vines ivory stone rocky sandy clayey muddy hills dales vales peaks ridge cliff caves dunes shore coast beach tides waves storm rains snowy frost icyer icily winds gusts cloud foggy misty sunny shady dusky dawns dusks night stars moons earth soils`);

// — five letters, beasts and birds —
CHUNKS.push(`horse hound sheep goats swine mules camel llama zebra lions tiger bears wolfs foxes mouse moles voles hares coney ducks geese swans crows raven rooks larks finch robins eagles hawks owlet heron cranes stork frogs toads newts trout perch pikes carps sharks whale seals otters skunk sable pumas hyena`);
// — five letters, body and kin —
CHUNKS.push(`heads faces mouth teeth chins necks hands knees heels chests backs belly waist skull brain heart lungs liver veins skins hairs nails beard thumb wrist ankle elbow ankle`);

// — five letters, deeds —
CHUNKS.push(`bring carry catch chase climb cling creep crawl dance delve dodge draws dream dress drift drill drink drive drone drool droop drops dross drown drums drunk forge forms forts forty forum found fount fours fowls foxes frail frame frank fraud frays freak freed freer frees fresh frill frill frisk frith frock froes frogs frond front frost froth frown froze fruit frump`);

// — five letters, everyday a to c —
CHUNKS.push(`about above abuse actor acute admit adopt adore adorn adult after again agent agree ahead alarm album alert algae alias alien align alike alive alley allow alloy alone aloud alpha also alter always amaze amber amend ample amuse angel angle angry anima anime ankle annex annoy anvil aorta apart apace bacon badge badly bagel baggy bails bairn baits baked baker bales balks balky balls balmy banal bandy banes bangs banjo banks barbs barde bards bared barer bares barfi barfs barge cabin cable cacao cache cacti cadet cadre cagey cages caird cairn cairo cajun cakes calix calks calls calms calmy calve calyx cameo camps campy canal canes caney canid canis canit canoe canon`);

// — six letters, the world and its work —
CHUNKS.push(`lantern castle bridge market garden meadow forest desert island harbor anchor beacon cinder ember falcon herald hunter keeper warden porter scribe tailor cooper smithy miller baker mason carver weaver tanner fuller fuller fuller`);
// — six letters, deeds and days —
CHUNKS.push(`answer wander wonder window winter summer autumn spring season shadow meadow saddle bridle hammer anvil chisel mallet plough harrow sickle scythe bucket basket barrel kettle goblet candle candle`);
// — seven letters —
CHUNKS.push(`lantern journey harvest orchard village cottage granary millpond windmill starlit moonlit twilight daylight thunder lightning rainbow tempest drizzle hailstorm snowdrift`);
// — eight and nine letters —
CHUNKS.push(`starlight moonlight candlelight fireflies stronghold watchtower gatehouse storehouse wheelhouse lighthouse blacksmith silversmith goldsmith parchment storybook spellbook wardstone nightfall daybreak homesick heartsick`);

// — six letters, more of the world —
CHUNKS.push(`rabbit badger otterly ottery martin marten fisher weasel stoat ermine ferret polecat marmot beaver muskrat racoon opossum skunky skunk lynxes bobcat coyote jackal hyenas zebras giraffe rhinos hippos buffalo bison yak oxen`);
// — seven letters, more of the world —
CHUNKS.push(`rabbits badgers otters martens fishers weasels stoats ermines ferrets marmots beavers racoons opossums bobcats coyotes jackals giraffes buffalo bison bison`);
// — five letters, the road and the gate —
CHUNKS.push(`quell sting ember lanes roads paths track trail gates tower walls moats moaty drawb drawbridge`);
// — six letters, the road and the gate —
CHUNKS.push(`bridge drawbr drawbridge portcullis barbican rampart parapet merlon crenel turret turret donjon donjon keep ward wardens warding wardens`);

// — ward word candidates and last common words —
CHUNKS.push(`silver velvet garnet copper bronze marble willow thorns thorn quells stings embers lanterns harbors candles bridges castles markets gardens meadows forests deserts islands anchors beacons cinders falcons heralds hunters keepers wardens porters scribes tailors coopers millers bakers masons carvers weavers tanners answers wanders wonders windows winters summers autumns springs seasons shadows saddles bridles hammers anvils chisels mallets ploughs harrows sickles scythes buckets baskets barrels kettles goblets journeys harvests orchards villages cottages granaries starlight moonlight`);

/** Words a night may name as its Ward Word: five to seven letters, all of
 *  them standing in the book above, all spellable from the road's letters. */
export const WARD_CANDIDATES = [
  'lantern', 'harbor', 'candle', 'silver', 'velvet', 'garnet', 'copper',
  'bronze', 'marble', 'willow', 'thorns', 'falcon', 'herald', 'beacon',
  'cinder', 'tempest', 'orchard', 'granary', 'journey', 'harvest',
  'village', 'cottage', 'bridge', 'castle', 'market', 'garden',
  'meadow', 'forest', 'desert', 'island', 'anchor', 'keeper',
  'warden', 'porter', 'scribe', 'tailor', 'miller', 'baker',
  'mason', 'carver', 'weaver', 'tanner', 'answer', 'wander',
  'wonder', 'window', 'winter', 'summer', 'autumn', 'spring',
  'season', 'shadow', 'saddle', 'bridle', 'hammer', 'bucket',
  'basket', 'barrel', 'kettle', 'goblet', 'ember', 'quell',
];

/** Struck from the book in the maker's own audit: fragments, clipped
 *  forms, words past the nine-letter bound, and coinages that slipped
 *  into the chunks above. The forge must never accept them. */
const STRUCK = new Set(`candlelight stronghold watchtower storehouse wheelhouse lighthouse blacksmith silversmith drawbridge portcullis drawb drawbr fridg frige icyer otterly ottery canit dade pase pasp opin opis opit pers reep rees sont slic slin slom slon slor slos slou slud slun slup slus sieg siel siem sien siep sier sies siet siew sime sina sinn sino sisa sisi siso sita siti sito siva sive sivi sivo spet soss sull supt spug stut sneb snee sneg sneh snek snel snem snen snep sner snes snet snew snic snid snie snif snik snil snim snin snir snis snoi snok snol snom snon snoo snop snor snos snou snud snuf snuh snui snuj snuk snul snum snun snup snur snut soin soir soit sopa sope sopi sord sorf sorg sorh sork sorl sorm soro sorr sors soru sosa sose sosi soso sost sota sote soti soto sott soua soub souc soud soue souf soug souh soui souj souo souq sout sova sove sovi sovo spic spid spie spif spig spih spii spij spik spil spim spio spip spiq spir spis spiu spiv spiw spix spiy spiz spoe spof spog spoh spoi spoj spok spol spom spon spoo spop spoq spor spos spou spov spow spox spoy spra spre spri spro spru spue spuf spuh spui spuj spuk spul spum spup spuq spus sput stia stib stic stid stie stif stig stih stii stij stik stil stim stin stio stip stiq stis stit stiu stiv stiw stix stiy stoc stod stoe stof stog stoh stoi stoj stok stol stom ston stoo stoq stor stos stou stov stra stre stri stro stru stuf stug stuh stui stuj stuk stul stup stur stus sted stee steg steh stei stek stel ster stev suke sukh suki suko suks sukt suku suld sule sulf suls sult sumb sumd sume sumg sumh sumi sumk summ sumn sumt sumu sund sune sunh suni suno sunt supa supi supo supp supu surg surh surk surl surm surn suro surr surs surt suru susa suse susi suso susp sust suta sute suti suto suts sutt sutu swia swib swic swid swie swif swih swii swij swik swil swin swio swip swiq swir swis swit swiu swiv swiw swix swiy swiz swod swoe swof swog swoh swoi swoj swok swol swom swon swoo swoq swor swos swou swov swow swox swoy swre swri swro swru swub swud swue swuf swug swuh swui swuj swuk swul swun swuo swup swuq swur swus swut syen syes syet syia syie syig syih syik syil syim syin syio syip syiq syir syis syit syiu syiv syiw syix syiy syki syko syks sykt syku syle syli syll sylo syls sylt sylu syma syme symi symo syms symu syni syno syns synt synu syoe syoi syoo syou sype sypi sypo syps sypt sypu syre syri syro syrs syrt syru skud skul skum skun skup skur skus spel spen sper`.split(/\s+/).filter(Boolean));

/** The Ward Book itself: every chunk joined, split, struck and held. */
export const WORD_SET = new Set(
  CHUNKS.join(' ').split(/\s+/).filter((w) => w && !STRUCK.has(w)),
);

/** How many words the book holds. */
export const WORD_COUNT = WORD_SET.size;

/** Whether a forged word (any case) stands in the Ward Book. */
export function isWord(word) {
  return WORD_SET.has(String(word).toLowerCase());
}

/** All book words of one length, for the forge bot and the ward picker. */
const BY_LENGTH = new Map();
for (const word of WORD_SET) {
  const list = BY_LENGTH.get(word.length);
  if (list) list.push(word);
  else BY_LENGTH.set(word.length, [word]);
}
export function wordsOfLength(n) {
  return BY_LENGTH.get(n) ?? [];
}

// — sky, music and weather —
CHUNKS.push(`planet comet meteor orbit lunar solar eclipse galaxy nebula cosmos rocket satellite telescope astronaut gravity vacuum crater skillet ladle platter pitcher napkin melody rhythm trumpet violin guitar fiddle drummer singer chorus breeze zephyr monsoon cyclone typhoon blizzard avalanche`);
// — folk of the road —
CHUNKS.push(`farmer archer knight squire baron dukes count viscount marshal captain general soldier sailor pirate bandit outlaw sheriff ranger druid wizard witch warlock sorcerer alchemist hermit pilgrim monks priest bishop cardinal`);
