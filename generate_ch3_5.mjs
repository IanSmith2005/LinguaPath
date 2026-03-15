import { writeFileSync, readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const r = (...p) => resolve(__dirname, ...p)

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mc(n, prompt, options, correctIndex, explanation) {
  return { _n: n, type: 'multiple-choice', points: 10, prompt, options, correctIndex, explanation }
}
function ty(n, prompt, acceptedAnswers, hint) {
  return { _n: n, type: 'typing', points: 15, prompt, acceptedAnswers, hint }
}
function buildExercises(levelId, defs) {
  return defs.map((d, i) => {
    const order = i + 1
    const id = `${levelId}-ex-${String(order).padStart(3, '0')}`
    if (d.type === 'multiple-choice') {
      return { id, type: d.type, levelId, order, points: d.points, prompt: d.prompt, options: d.options, correctIndex: d.correctIndex, explanation: d.explanation }
    } else {
      return { id, type: d.type, levelId, order, points: d.points, prompt: d.prompt, acceptedAnswers: d.acceptedAnswers, hint: d.hint }
    }
  })
}

// ─── Level definitions (id, title, description, icon, colorClass, exercises) ──

const LEVELS = [

  // ════════════════════════════════════════════════════════════════════════════
  // CHAPTER 3 — Hostel Life, Madrid  (pt-033 … pt-048)
  // ════════════════════════════════════════════════════════════════════════════

  { id:'pt-033', order:33, title:'Hostel Basics', description:"Check into the Madrid hostel — beds, bathrooms and backpacks", icon:'🛏️', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'cama' mean?",['chair','window','bed','door'],2,"'Cama' = bed."),
      mc(2,"What does 'banheiro' mean?",['kitchen','bathroom','bedroom','garden'],1,"'Banheiro' = bathroom."),
      mc(3,"What does 'mochila' mean?",['suitcase','wallet','backpack','bag'],2,"'Mochila' = backpack."),
      mc(4,"What does 'andar' mean?",['to sit','floor / to walk','to sleep','to wait'],1,"'Andar' = floor or to walk — context decides."),
      mc(5,"You drop your bags in the hostel dormitory. There are six beds. What word describes each one?",['quarto','chave','cama','banheiro'],2,"'Cama' = bed."),
      mc(6,"It's your first night. You need to freshen up. Which word tells you where the shower is?",['cama','mochila','andar','banheiro'],3,"'Banheiro' = bathroom."),
      ty(7,"You arrive at the hostel with all your belongings on your back. What is the Portuguese word for 'backpack'?",['mochila','Mochila'],"Mochila = backpack."),
      ty(8,"Fill in the gap: 'Minha ___ está no quarto.' — your bag is in the room.",['mochila','Mochila'],"The word that means backpack."),
      ty(9,"Fill in the gap: 'Eu preciso de uma ___.' — you need a bed.",['cama','Cama'],"Cama = bed."),
      ty(10,"Ask 'Where is the bathroom?'",['Onde é o banheiro?','onde é o banheiro?','Onde fica o banheiro?','onde fica o banheiro?','Onde e o banheiro?','onde e o banheiro?'],"Onde é/fica = where is. Banheiro = bathroom."),
    ]},

  { id:'pt-034', order:34, title:'Checking In', description:"Confirm your reservation, show your passport and sort out nights", icon:'🗂️', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'número' mean?",['name','number','room','door'],1,"'Número' = number."),
      mc(2,"'Noite' means? (ch2 review)",['morning','afternoon','night','day'],2,"'Noite' = night."),
      mc(3,"The receptionist asks 'Qual é o seu nome?' What are they asking?",['What is your room number?','What is your name?','Do you have a reservation?','How many nights?'],1,"'Nome' = name — from chapter 1."),
      mc(4,"'Eu preciso do seu passaporte.' What do they need?",['your key','your credit card','your passport','your room number'],2,"'Passaporte' = passport."),
      mc(5,"You booked online. Which phrase do you say first?",['Eu tenho uma cama.','Eu tenho uma reserva.','Meu passaporte está aqui.','Eu fico uma noite.'],1,"'Eu tenho uma reserva.' = I have a reservation."),
      mc(6,"The receptionist asks 'Quantas noites?' What are they asking?",['Where are you from?','Do you have a passport?','How many nights?','What is your name?'],2,"'Quantas noites?' = How many nights?"),
      ty(7,"Hand over your ID and say 'Here is my passport.'",['Aqui está meu passaporte.','aqui está meu passaporte.','Aqui esta meu passaporte.','aqui esta meu passaporte.'],"Aqui está = here is. Passaporte = passport."),
      ty(8,"Tell the receptionist you'll be staying for three nights.",['Eu fico três noites.','eu fico três noites.','Eu fico tres noites.','eu fico tres noites.','Fico três noites.','fico três noites.'],"Eu fico = I stay. Três = three. Noites = nights."),
      ty(9,"Fill in the gap: 'Eu tenho uma ___.' — you have a booking.",['reserva','Reserva'],"Reserva = reservation."),
      ty(10,"Fill in the gap: 'Qual é o seu ___?' — they want your name.",['nome','Nome'],"Nome = name."),
    ]},

  { id:'pt-035', order:35, title:'Dorm Life', description:"Navigate noise, silence and early mornings in the dorm", icon:'🌙', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'barulho' mean?",['silence','music','noise','sleep'],2,"'Barulho' = noise."),
      mc(2,"What does 'silêncio' mean?",['noise','silence','sleep','time'],1,"'Silêncio' = silence."),
      mc(3,"What does 'hora' mean?",['hour / time','room','bed','day'],0,"'Hora' = hour or time."),
      mc(4,"What does 'cedo' mean?",['late','early','now','tomorrow'],1,"'Cedo' = early."),
      mc(5,"It's 2am and your dorm neighbour is making a lot of noise. Which word describes the situation?",['silêncio','cedo','barulho','hora'],2,"'Barulho' = noise."),
      mc(6,"A sign reads 'SILÊNCIO após 22h.' What does this mean?",['Silence after 10pm','Open after 10pm','Noise at 10pm','Early wake-up at 10'],0,"'Silêncio' = silence. 'Após' = after."),
      ty(7,"Your dorm neighbour is snoring loudly. Say 'There is a lot of noise!'",['Tem muito barulho!','tem muito barulho!','Há muito barulho!','há muito barulho!'],"Tem muito = there is a lot of. Barulho = noise."),
      ty(8,"Fill in the gap: '___ favor, silêncio!' — politely asking for quiet.",['Por','por'],"Por favor = please — from chapter 2."),
      ty(9,"Fill in the gap: 'É muito ___!' — it's very early!",['cedo','Cedo'],"Cedo = early."),
      ty(10,"Ask what time it is: 'What time is it?'",['Que horas são?','que horas são?','Que horas sao?','que horas sao?','Que hora é?','que hora é?'],"Que horas são? = What time is it?"),
    ]},

  { id:'pt-036', order:36, title:'Hostel Facilities', description:"Find the kitchen, wifi and common room", icon:'🍳', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'cozinha' mean?",['bathroom','kitchen','bedroom','laundry'],1,"'Cozinha' = kitchen."),
      mc(2,"What does 'grátis' mean?",['expensive','available','free','included'],2,"'Grátis' = free (no cost)."),
      mc(3,"What does 'sala comum' mean?",['private room','common room','living room','bathroom'],1,"'Sala comum' = common room."),
      mc(4,"You want to connect your phone. Which word do you look for?",['cozinha','wifi','sala','cama'],1,"'Wifi' — same as English."),
      mc(5,"'O café da manhã é grátis.' What does this mean?",['Breakfast is included.','Breakfast is expensive.','Breakfast is not available.','Breakfast is in the kitchen.'],0,"'Grátis' = free. Breakfast is included."),
      mc(6,"You want to make your own food. Where do you go?",['sala comum','banheiro','cozinha','quarto'],2,"'Cozinha' = kitchen — the place to cook."),
      ty(7,"Ask 'Does the hostel have wifi?'",['O hostel tem wifi?','o hostel tem wifi?','Tem wifi?','tem wifi?','Tem wifi no hostel?','tem wifi no hostel?'],"Tem = is there. Wifi = same as English."),
      ty(8,"Say 'The wifi is free.'",['O wifi é grátis.','o wifi é grátis.','O wifi e gratis.','o wifi e gratis.'],"Grátis = free."),
      ty(9,"Fill in the gap: 'A ___ está no segundo andar.' — the kitchen is on the second floor.",['cozinha','Cozinha'],"Cozinha = kitchen."),
      ty(10,"Ask 'Where is the common room?'",['Onde é a sala comum?','onde é a sala comum?','Onde fica a sala comum?','onde fica a sala comum?','Onde e a sala comum?','onde e a sala comum?'],"Onde é/fica = where is. Sala comum = common room."),
    ]},

  { id:'pt-037', order:37, title:'Asking for Things', description:"Request towels, soap and pillows from hostel staff", icon:'🧴', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'preciso de' mean?",['I want','I need','I have','I see'],1,"'Preciso de' = I need."),
      mc(2,"What does 'toalha' mean?",['pillow','blanket','towel','soap'],2,"'Toalha' = towel."),
      mc(3,"What does 'sabonete' mean?",['shampoo','soap','toothbrush','towel'],1,"'Sabonete' = soap."),
      mc(4,"What does 'travesseiro' mean?",['blanket','pillow','mattress','sheet'],1,"'Travesseiro' = pillow."),
      mc(5,"You arrive at your dorm and the bed has nothing on it. You approach the staff and say...",['Preciso de uma toalha.','Eu tenho uma reserva.','Onde é o banheiro?','O quarto é pequeno.'],0,"'Preciso de uma toalha.' = I need a towel."),
      mc(6,"'As toalhas são grátis.' What does this mean?",['Towels cost extra.','Towels are free.','Towels are in the room.','Towels are not available.'],1,"'Grátis' = free — from level 036."),
      ty(7,"Say 'I need a towel.'",['Preciso de uma toalha.','preciso de uma toalha.'],"Preciso de = I need. Toalha = towel."),
      ty(8,"Say 'I need soap.'",['Preciso de sabonete.','preciso de sabonete.'],"Sabonete = soap."),
      ty(9,"Fill in the gap: 'Preciso ___ uma toalha.' — I need a towel.",['de','De'],"'Preciso de' = I need. The missing word is 'de'."),
      ty(10,"Say 'I need a blanket.'",['Preciso de um cobertor.','preciso de um cobertor.'],"Cobertor = blanket. Preciso de = I need."),
    ]},

  { id:'pt-038', order:38, title:'Review A', description:"Recap of hostel basics, checking in, dorm life, facilities and requests", icon:'🔄', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'cama' mean?",['door','window','bed','floor'],2,"'Cama' = bed."),
      mc(2,"What does 'banheiro' mean?",['kitchen','common room','bedroom','bathroom'],3,"'Banheiro' = bathroom."),
      mc(3,"What does 'barulho' mean?",['silence','noise','time','early'],1,"'Barulho' = noise."),
      mc(4,"What does 'grátis' mean?",['expensive','available','free','included'],2,"'Grátis' = free."),
      mc(5,"You arrive at midnight. Your dorm is dark. What word describes what you need most?",['barulho','silêncio','cedo','hora'],1,"'Silêncio' = silence — keep it quiet at midnight."),
      mc(6,"The sign reads 'Cozinha aberta até as 22h'. What is open until 10pm?",['bathroom','common room','kitchen','reception'],2,"'Cozinha' = kitchen."),
      ty(7,"Say 'I need a towel.'",['Preciso de uma toalha.','preciso de uma toalha.'],"Preciso de = I need. Toalha = towel."),
      ty(8,"Fill in the gap: 'Tem muito ___.' — it's very noisy.",['barulho','Barulho'],"Barulho = noise."),
      ty(9,"Fill in the gap: 'O café da manhã é ___.' — breakfast is free.",['grátis','Grátis','gratis','Gratis'],"Grátis = free."),
      ty(10,"Ask 'Where is the bathroom?'",['Onde é o banheiro?','onde é o banheiro?','Onde fica o banheiro?','onde fica o banheiro?'],"Onde é/fica = where is. Banheiro = bathroom."),
    ]},

  { id:'pt-039', order:39, title:'Halfway Exam', description:"Ch3 so far plus greetings and hotel words from ch1–2", icon:'📝', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'obrigado' mean? (ch2 review)",['please','excuse me','thank you','sorry'],2,"'Obrigado' = thank you."),
      mc(2,"What does 'sala comum' mean?",['reception','kitchen','common room','private room'],2,"'Sala comum' = common room."),
      mc(3,"It's 5am. Which word describes the time?",['tarde','barulho','cedo','hora'],2,"'Cedo' = early — 5am is very early."),
      mc(4,"What does 'reserva' mean? (ch2 review)",['passport','key','reservation','room'],2,"'Reserva' = reservation."),
      mc(5,"You enter the hostel at 9pm. What is the correct greeting?",['Bom dia!','Boa tarde!','Boa noite!','Olá, bom dia!'],2,"'Boa noite' = good evening — from chapter 1."),
      mc(6,"The dorm is completely silent at midnight. Which word describes it?",['barulho','cedo','silêncio','hora'],2,"'Silêncio' = silence."),
      ty(7,"Greet the hostel receptionist in the morning.",['Bom dia!','bom dia!','Bom dia','bom dia'],"Bom dia = good morning — from chapter 1."),
      ty(8,"Tell the receptionist you need a towel.",['Preciso de uma toalha.','preciso de uma toalha.'],"Preciso de = I need. Toalha = towel."),
      ty(9,"Fill in the gap: 'Eu tenho uma ___.' — you have a reservation.",['reserva','Reserva'],"Reserva = reservation — from chapter 2."),
      ty(10,"Say 'Good night!' as you head to bed.",['Boa noite!','boa noite!','Boa noite','boa noite'],"Boa noite = good night — from chapter 1."),
    ]},

  { id:'pt-040', order:40, title:'Meeting Travellers', description:"Ask where people are from and what languages they speak", icon:'🌍', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'língua' mean?",['country','language','world','trip'],1,"'Língua' = language."),
      mc(2,"What does 'mundo' mean?",['map','country','world','city'],2,"'Mundo' = world."),
      mc(3,"What does 'país' mean?",['people','country','language','place'],1,"'País' = country."),
      mc(4,"What does 'viajar' mean?",['to arrive','to leave','to travel','to stay'],2,"'Viajar' = to travel."),
      mc(5,"A fellow traveller says 'De onde você é?' What are they asking?",['What is your name?','Where are you from?','How long are you staying?','Do you speak Portuguese?'],1,"'De onde você é?' = Where are you from?"),
      mc(6,"You want to ask what language a new friend speaks. What do you say?",['De onde você é?','Que língua você fala?','Quanto tempo você fica?','Você viaja muito?'],1,"'Que língua você fala?' = What language do you speak?"),
      ty(7,"Ask a traveller 'Where are you from?'",['De onde você é?','de onde você é?','De onde voce e?','de onde voce e?'],"De onde = from where. Você é = you are."),
      ty(8,"Say 'I speak Portuguese.'",['Eu falo português.','eu falo português.','Eu falo portugues.','eu falo portugues.','Falo português.','falo português.'],"Falo = I speak. Português = Portuguese."),
      ty(9,"Fill in the gap: 'Você fala que ___?' — asking what language they speak.",['língua','lingua','Língua','Lingua'],"Língua = language."),
      ty(10,"Say 'I travel the world.'",['Eu viajo o mundo.','eu viajo o mundo.','Eu viajo pelo mundo.','eu viajo pelo mundo.'],"Viajar = to travel. Mundo = world."),
    ]},

  { id:'pt-041', order:41, title:'Day Out in Madrid', description:"Visit museums, markets and the city centre", icon:'🏛️', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'museu' mean?",['market','museum','centre','park'],1,"'Museu' = museum."),
      mc(2,"What does 'mercado' mean?",['mall','market','museum','metro'],1,"'Mercado' = market."),
      mc(3,"What does 'centro' mean?",['north','centre','south','suburb'],1,"'Centro' = centre / downtown."),
      mc(4,"What does 'entrada' mean?",['exit','entrance / ticket','map','street'],1,"'Entrada' = entrance or ticket."),
      mc(5,"Which word tells you where the action is — the middle of the city?",['museu','mercado','centro','entrada'],2,"'Centro' = centre."),
      mc(6,"At the museum door you say 'Uma entrada, por favor.' What did you ask for?",['A map','One ticket','The exit','The museum'],1,"'Entrada' = ticket / entrance."),
      ty(7,"Ask 'Where is the market?'",['Onde é o mercado?','onde é o mercado?','Onde fica o mercado?','onde fica o mercado?'],"Onde é/fica = where is. Mercado = market."),
      ty(8,"Say 'One ticket, please.'",['Uma entrada, por favor.','uma entrada, por favor.','Uma entrada por favor.','uma entrada por favor.'],"Uma entrada = one ticket. Por favor = please."),
      ty(9,"Fill in the gap: 'O ___ está no centro.' — the museum is in the centre.",['museu','Museu'],"Museu = museum."),
      ty(10,"Fill in the gap: 'Eu quero ir ao ___.' — you want to go to the market.",['mercado','Mercado'],"Mercado = market."),
    ]},

  { id:'pt-042', order:42, title:'Getting Back', description:"Find your way back to the hostel — doors, paths and late arrivals", icon:'🚪', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'porta' mean?",['window','door','floor','wall'],1,"'Porta' = door."),
      mc(2,"What does 'voltar' mean?",['to leave','to arrive','to return','to find'],2,"'Voltar' = to return."),
      mc(3,"What does 'tarde' mean here?",['early','on time','late','far'],2,"'Tarde' can mean afternoon OR late — here it means late."),
      mc(4,"What does 'caminho' mean?",['road','map','way / path','direction'],2,"'Caminho' = way or path."),
      mc(5,"You got caught up exploring and it's now dark. What word describes your timing?",['cedo','silêncio','tarde','hora'],2,"'Tarde' = late."),
      mc(6,"You ask 'Qual é o caminho para o centro?' What are you asking?",['Where is the museum?','What is the way to the centre?','How far is the market?','Which door is the hostel?'],1,"'Caminho' = way. 'Para o centro' = to the centre."),
      ty(7,"Say 'I'm returning late.'",['Eu volto tarde.','eu volto tarde.','Volto tarde.','volto tarde.'],"Voltar = to return. Tarde = late."),
      ty(8,"Ask 'What is the way to the hostel?'",['Qual é o caminho para o hostel?','qual é o caminho para o hostel?','Qual e o caminho para o hostel?','qual e o caminho para o hostel?'],"Qual é o caminho = what is the way. Para = to."),
      ty(9,"Fill in the gap: 'Eu ___ ao hostel.' — I return to the hostel.",['volto','Volto'],"Voltar — first person: eu volto."),
      ty(10,"Fill in the gap: 'A ___ do hostel está aberta.' — the hostel door is open.",['porta','Porta'],"Porta = door."),
    ]},

  { id:'pt-043', order:43, title:'Familiar Problems', description:"Handle being lost and asking for help — repeats ch1 phrases", icon:'❓', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'perdido' mean?",['tired','hungry','lost','confused'],2,"'Perdido' = lost."),
      mc(2,"What does 'ajuda' mean?",['map','direction','help','problem'],2,"'Ajuda' = help."),
      mc(3,"What does 'problema' mean?",['question','answer','problem','solution'],2,"'Problema' = problem."),
      mc(4,"'Não entendo' means?",['I agree',"I don't understand","I don't know","I don't want"],1,"'Não entendo' = I don't understand."),
      mc(5,"You've been wandering Madrid for an hour. Which word describes you?",['perdido','tarde','cedo','barulho'],0,"'Perdido' = lost."),
      mc(6,"Someone speaks to you very fast. What do you say?",['Desculpe, não entendo.','Obrigado, entendo.','Sim, eu entendo.','Por favor, entendo.'],0,"'Desculpe' = sorry (ch2). 'Não entendo' = I don't understand."),
      ty(7,"Call out for help. Say 'Help!'",['Ajuda!','ajuda!','Socorro!','socorro!'],"Ajuda = help — call it loudly!"),
      ty(8,"Say 'I'm lost.'",['Estou perdido.','estou perdido.','Estou perdida.','estou perdida.','Eu estou perdido.','eu estou perdido.'],"Estou = I am. Perdido/a = lost."),
      ty(9,"Ask someone to speak more slowly.",['Por favor, fale mais devagar.','por favor, fale mais devagar.','Fale mais devagar, por favor.','fale mais devagar, por favor.'],"Fale mais devagar = speak more slowly."),
      ty(10,"Fill in the gap: 'Eu tenho um ___.' — you have a problem.",['problema','Problema'],"Problema = problem."),
    ]},

  { id:'pt-044', order:44, title:'Paying at the Hostel', description:"Handle cards, cash, bills and prices — repeats ch2 words", icon:'💳', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'cartão' mean?",['cash','card','coin','bill'],1,"'Cartão' = card."),
      mc(2,"What does 'caro' mean?",['cheap','free','expensive','included'],2,"'Caro' = expensive."),
      mc(3,"What does 'barato' mean?",['expensive','free','cheap','extra'],2,"'Barato' = cheap."),
      mc(4,"'Conta' means? (ch2 review)",['room','bill','key','floor'],1,"'Conta' = bill — from chapter 2."),
      mc(5,"You check out and the price is much higher than expected. How do you describe it?",['barato','grátis','caro','conta'],2,"'Caro' = expensive."),
      mc(6,"'Só aceitamos dinheiro.' What do they mean?",['We only accept cards.','We only accept cash.','We accept all payments.',"We don't accept payment now."],1,"'Dinheiro' = cash. 'Só' = only."),
      ty(7,"Ask 'Can I pay by card?'",['Posso pagar com cartão?','posso pagar com cartão?','Posso pagar com cartao?','posso pagar com cartao?'],"Posso pagar = can I pay. Com cartão = by card."),
      ty(8,"Ask for the bill. 'The bill, please.'",['A conta, por favor.','a conta, por favor.','A conta por favor.','a conta por favor.'],"Conta = bill. Por favor = please."),
      ty(9,"Fill in the gap: 'O hostel é muito ___.' — the hostel is very cheap.",['barato','Barato'],"Barato = cheap."),
      ty(10,"Fill in the gap: 'Só aceito ___.' — I only accept cash.",['dinheiro','Dinheiro'],"Dinheiro = cash / money."),
    ]},

  { id:'pt-045', order:45, title:'Morning Routine', description:"Wake up, shower and have breakfast before moving on", icon:'☀️', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'acordar' mean?",['to sleep','to wake up','to eat','to shower'],1,"'Acordar' = to wake up."),
      mc(2,"What does 'banho' mean?",['breakfast','shower / bath','room','morning'],1,"'Banho' = shower / bath."),
      mc(3,"'Pronto' means?",['tired','ready','late','clean'],1,"'Pronto' = ready."),
      mc(4,"'Café da manhã' means? (ch2 review)",['lunch','dinner','breakfast','coffee'],2,"'Café da manhã' = breakfast — from chapter 2."),
      mc(5,"Your alarm goes off at 7am. Which word describes what happens to you?",['dormir','banho','acordar','manhã'],2,"'Acordar' = to wake up."),
      mc(6,"Your friend says 'Eu já tomei banho.' What have they done?",['They already had breakfast.','They already showered.','They are ready to leave.','They woke up late.'],1,"'Tomei banho' = took a shower."),
      ty(7,"Say 'I'm going to shower.'",['Eu vou tomar banho.','eu vou tomar banho.','Vou tomar banho.','vou tomar banho.'],"Vou tomar = I'm going to take. Banho = shower."),
      ty(8,"Say 'I wake up early.'",['Eu acordo cedo.','eu acordo cedo.','Acordo cedo.','acordo cedo.'],"Acordo = I wake up. Cedo = early."),
      ty(9,"Fill in the gap: 'Bom ___!' — greeting your roommates in the morning.",['dia','Dia'],"Bom dia = good morning — from chapter 1."),
      ty(10,"Fill in the gap: 'Eu estou ___.' — you're ready to go.",['pronto','Pronto','pronta','Pronta'],"Pronto/a = ready."),
    ]},

  { id:'pt-046', order:46, title:'Moving On', description:"Say goodbye, wish good luck and head to the next destination", icon:'🎒', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'próximo' mean?",['last','first','next','previous'],2,"'Próximo' = next."),
      mc(2,"What does 'viagem' mean?",['arrival','trip / journey','destination','hotel'],1,"'Viagem' = trip or journey."),
      mc(3,"What does 'partida' mean?",['arrival','destination','departure','delay'],2,"'Partida' = departure."),
      mc(4,"'Sorte' means?",['love','trip','luck','road'],2,"'Sorte' = luck."),
      mc(5,"You've packed your mochila and you're leaving. What do you say to your new friends?",['Olá!','Tchau! Boa viagem!','Bom dia!','Preciso de ajuda.'],1,"'Tchau' = bye (ch1). 'Boa viagem' = have a good trip."),
      mc(6,"'Boa sorte na sua próxima viagem!' What are they wishing you?",['Happy birthday on your next trip!','Good luck on your next trip!','Goodbye on your next adventure!','Have fun in your next city!'],1,"'Boa sorte' = good luck. 'Próxima viagem' = next trip."),
      ty(7,"Say goodbye and wish someone a good trip.",['Tchau! Boa viagem!','tchau! boa viagem!','Tchau, boa viagem!','tchau, boa viagem!','Boa viagem!','boa viagem!'],"Tchau = bye. Boa viagem = have a good trip."),
      ty(8,"Say 'Good luck!'",['Boa sorte!','boa sorte!','Boa sorte','boa sorte'],"Boa sorte = good luck."),
      ty(9,"Fill in the gap: 'A minha ___ é amanhã.' — your departure is tomorrow.",['partida','Partida'],"Partida = departure."),
      ty(10,"Fill in the gap: 'A ___ viagem vai ser em Roma.' — the next trip will be in Rome.",['próxima','Próxima','proxima','Proxima'],"Próxima = next (feminine)."),
    ]},

  { id:'pt-047', order:47, title:'Key Verbs 3', description:"Master ficar, voltar, encontrar and esquecer", icon:'🔑', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'encontrar' mean?",['to lose','to find / meet','to buy','to forget'],1,"'Encontrar' = to find or to meet."),
      mc(2,"What does 'esquecer' mean?",['to remember','to find','to forget','to look for'],2,"'Esquecer' = to forget."),
      mc(3,"'Ficar' means? (ch2 review)",['to leave','to arrive','to stay','to travel'],2,"'Ficar' = to stay — from chapter 2."),
      mc(4,"'Voltar' means? (ch3 review)",['to go','to stay','to return','to find'],2,"'Voltar' = to return — from level 042."),
      mc(5,"You left your mochila at the museum. What happened?",['Você encontrou sua mochila.','Você esqueceu sua mochila.','Você perdeu sua mochila.','Você comprou uma mochila.'],1,"'Esqueceu' = forgot. You forgot your backpack."),
      mc(6,"You run into a hostel friend on the street. You say 'Que bom encontrar você!' What does this mean?",['What a coincidence!','How great to find / meet you!','I forgot your name!','I\'m glad you returned!'],1,"'Que bom encontrar você' = How great to meet you!"),
      ty(7,"Say 'I forgot my key.'",['Eu esqueci minha chave.','eu esqueci minha chave.','Esqueci minha chave.','esqueci minha chave.'],"Esqueci = I forgot. Minha chave = my key."),
      ty(8,"Say 'I'm going to stay in Madrid.'",['Eu vou ficar em Madrid.','eu vou ficar em Madrid.','Vou ficar em Madrid.','vou ficar em Madrid.'],"Vou ficar = I'm going to stay."),
      ty(9,"Fill in the gap: 'Eu vou ___ ao hostel.' — I'm going to return to the hostel.",['voltar','Voltar'],"Voltar = to return."),
      ty(10,"Fill in the gap: 'Eu não consigo ___ meu quarto.' — I can't find my room.",['encontrar','Encontrar'],"Encontrar = to find."),
    ]},

  { id:'pt-048', order:48, title:'Final Chapter Exam', description:"Comprehensive test — all of chapter 3 plus ch1 and ch2 review", icon:'🏆', colorClass:'bg-green-500',
    defs:[
      mc(1,"What does 'mochila' mean?",['suitcase','wallet','backpack','bag'],2,"'Mochila' = backpack."),
      mc(2,"'Preciso de' means?",['I want','I need','I have','I like'],1,"'Preciso de' = I need."),
      mc(3,"What does 'barulho' mean?",['silence','music','noise','sleep'],2,"'Barulho' = noise."),
      mc(4,"'Língua' means?",['country','language','world','trip'],1,"'Língua' = language."),
      mc(5,"You check out and the receptionist says 'Boa viagem!' What are they saying?",['Have a good sleep!','Have a good trip!','Good luck with your exam!','Come back soon!'],1,"'Boa viagem' = have a good trip."),
      mc(6,"Your key doesn't work. Which phrase fits best?",['Eu preciso de uma toalha.','Eu tenho um problema com minha chave.','Preciso de sabonete.','O banheiro está ocupado.'],1,"'Problema' = problem. 'Chave' = key."),
      ty(7,"Say 'I speak Portuguese.'",['Eu falo português.','eu falo português.','Falo português.','falo português.','Eu falo portugues.','eu falo portugues.'],"Falo = I speak. Português = Portuguese."),
      ty(8,"Ask 'Where is the common room?'",['Onde é a sala comum?','onde é a sala comum?','Onde fica a sala comum?','onde fica a sala comum?'],"Onde é/fica = where is. Sala comum = common room."),
      ty(9,"Fill in the gap: 'Eu ___ meu passaporte.' — I forgot my passport.",['esqueci','Esqueci'],"Esqueci = I forgot — from Key Verbs 3."),
      ty(10,"Translate: 'I need help. I'm lost.'",['Preciso de ajuda. Estou perdido.','preciso de ajuda. estou perdido.','Preciso de ajuda. Estou perdida.','Preciso de ajuda, estou perdido.'],"Preciso de ajuda = I need help. Estou perdido/a = I'm lost."),
    ]},

  // ════════════════════════════════════════════════════════════════════════════
  // CHAPTER 4 — Ordering Food, Rome  (pt-049 … pt-064)
  // ════════════════════════════════════════════════════════════════════════════

  { id:'pt-049', order:49, title:'Restaurant Vocab', description:"Tables, waiters and menus at a Roman trattoria", icon:'🍽️', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'comida' mean?",['drink','food','table','bill'],1,"'Comida' = food."),
      mc(2,"What does 'mesa' mean?",['chair','menu','table','waiter'],2,"'Mesa' = table."),
      mc(3,"What does 'garçom' mean?",['chef','table','waiter','menu'],2,"'Garçom' = waiter."),
      mc(4,"What does 'cardápio' mean?",['bill','menu','food','drink'],1,"'Cardápio' = menu."),
      mc(5,"A smiling staff member comes to seat you. What is this person called?",['cardápio','mesa','garçom','comida'],2,"'Garçom' = waiter."),
      mc(6,"The waiter places a booklet listing all the dishes in front of you. What is it?",['conta','cardápio','mesa','comida'],1,"'Cardápio' = menu."),
      ty(7,"Call the waiter over. 'Waiter, please!'",['Garçom, por favor!','garçom, por favor!','Garcom, por favor!','garcom, por favor!','Garçom!','garçom!'],"Garçom = waiter. Por favor = please."),
      ty(8,"Ask for the menu. 'Can I see the menu?'",['Posso ver o cardápio?','posso ver o cardápio?','Posso ver o cardapio?','posso ver o cardapio?','O cardápio, por favor.','o cardápio, por favor.'],"Posso ver = can I see. Cardápio = menu."),
      ty(9,"Fill in the gap: 'Uma ___ para dois, por favor.' — a table for two.",['mesa','Mesa'],"Mesa = table."),
      ty(10,"Fill in the gap: 'A ___ está deliciosa.' — the food is delicious.",['comida','Comida'],"Comida = food."),
    ]},

  { id:'pt-050', order:50, title:'More Food & Drink', description:"Juice, wine, bread, dessert and water", icon:'🍷', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'suco' mean?",['coffee','juice','wine','water'],1,"'Suco' = juice."),
      mc(2,"What does 'vinho' mean?",['beer','juice','wine','water'],2,"'Vinho' = wine."),
      mc(3,"What does 'pão' mean?",['rice','pasta','bread','cake'],2,"'Pão' = bread."),
      mc(4,"What does 'sobremesa' mean?",['appetizer','main course','dessert','salad'],2,"'Sobremesa' = dessert."),
      mc(5,"The waiter asks 'Quer sobremesa?' What are they offering?",['more bread','another drink','dessert','a starter'],2,"'Sobremesa' = dessert."),
      mc(6,"You're at a sunny table in Rome and want something cold and fruity. Which drink?",['vinho','pão','suco','sobremesa'],2,"'Suco' = juice — refreshing and fruity."),
      ty(7,"Order water. 'Water, please.'",['Água, por favor.','água, por favor.','Agua, por favor.','agua, por favor.'],"Água = water. Por favor = please."),
      ty(8,"Ask for bread. 'Bread, please.'",['Pão, por favor.','pão, por favor.','Pan, por favor.','pan, por favor.'],"Pão = bread."),
      ty(9,"Fill in the gap: 'Um ___ tinto, por favor.' — a red wine.",['vinho','Vinho'],"Vinho = wine. Tinto = red."),
      ty(10,"Fill in the gap: 'Eu quero ___ de laranja.' — I want orange juice.",['suco','Suco'],"Suco = juice."),
    ]},

  { id:'pt-051', order:51, title:'Ordering Process', description:"Tell the waiter what you want — quero, para mim, também", icon:'📋', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'quero' mean?",['I have','I want','I need','I like'],1,"'Quero' = I want."),
      mc(2,"What does 'para mim' mean?",['for you','for me','for us','for them'],1,"'Para mim' = for me."),
      mc(3,"What does 'também' mean?",['only','also / too','already','maybe'],1,"'Também' = also / too."),
      mc(4,"'Só' means in this context?",['always','only / just','very','not'],1,"'Só' = only / just."),
      mc(5,"The waiter asks 'O que você quer?' What are they asking?",['Are you ready?','What do you want?','Can I help you?','Do you want dessert?'],1,"'O que você quer?' = What do you want?"),
      mc(6,"Your friend orders pasta. You want the same. You say...",['Para mim também.','Só para mim.','Eu não quero.','O cardápio, por favor.'],0,"'Para mim também' = for me too."),
      ty(7,"Order pizza. 'I want the pizza, please.'",['Eu quero a pizza, por favor.','eu quero a pizza, por favor.','Quero a pizza, por favor.','quero a pizza, por favor.'],"Eu quero = I want. Por favor = please."),
      ty(8,"Say 'Only for me.'",['Só para mim.','só para mim.','So para mim.','so para mim.'],"Só = only. Para mim = for me."),
      ty(9,"Fill in the gap: 'Para ___, por favor.' — for me, please.",['mim','Mim'],"Para mim = for me."),
      ty(10,"Tell the waiter you also want juice.",['Eu também quero suco.','eu também quero suco.','Também quero suco.','também quero suco.','Eu tambem quero suco.','eu tambem quero suco.'],"Também = also / too. Suco = juice."),
    ]},

  { id:'pt-052', order:52, title:'Describing Food', description:"Tasty, sweet, salty, cold and hot", icon:'😋', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'gostoso' mean?",['spicy','tasty / delicious','salty','cold'],1,"'Gostoso' = tasty / delicious."),
      mc(2,"What does 'doce' mean?",['salty','bitter','sweet','sour'],2,"'Doce' = sweet."),
      mc(3,"What does 'salgado' mean?",['sweet','spicy','salty / savoury','bland'],2,"'Salgado' = salty / savoury."),
      mc(4,"What does 'frio' mean?",['hot','warm','cold','fresh'],2,"'Frio' = cold."),
      mc(5,"Your soup arrives steaming. What word describes it?",['frio','doce','quente','salgado'],2,"'Quente' = hot."),
      mc(6,"You take a bite of the tiramisu and close your eyes. 'Que ___!' — which word fits?",['salgado','frio','gostoso','quente'],2,"'Gostoso' = tasty — perfect for dessert."),
      ty(7,"Complain that your soup is cold. 'This soup is cold!'",['Esta sopa está fria!','esta sopa está fria!','A sopa está fria!','a sopa está fria!'],"Fria = cold (feminine). Está = is."),
      ty(8,"Say 'This dessert is very sweet.'",['Esta sobremesa é muito doce.','esta sobremesa é muito doce.','A sobremesa é muito doce.','a sobremesa é muito doce.'],"Muito doce = very sweet. Sobremesa = dessert."),
      ty(9,"Fill in the gap: 'O pão está muito ___.' — the bread is very salty.",['salgado','Salgado'],"Salgado = salty."),
      ty(10,"Fill in the gap: 'A comida está muito ___.' — the food is very tasty.",['gostosa','Gostosa','gostoso','Gostoso'],"Gostosa/o = tasty / delicious."),
    ]},

  { id:'pt-053', order:53, title:'Menu Questions', description:"Ask what's on the menu — qual, tem, recomendo, vegetariano", icon:'🥗', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'qual' mean?",['how','when','which / what','where'],2,"'Qual' = which or what."),
      mc(2,"What does 'vegetariano' mean?",['vegan','gluten-free','vegetarian','organic'],2,"'Vegetariano' = vegetarian."),
      mc(3,"'Tem' in a question means?",['Is there / Do you have','I have','They have','We have'],0,"'Tem?' = Is there? / Do you have?"),
      mc(4,"What does 'hoje' mean?",['yesterday','today','tomorrow','now'],1,"'Hoje' = today."),
      mc(5,"You don't eat meat. What word describes your diet?",['salgado','vegetariano','doce','gostoso'],1,"'Vegetariano' = vegetarian."),
      mc(6,"The waiter says 'Recomendo o peixe hoje.' What are they telling you?",['The fish is sold out today.','I recommend the fish today.','The fish is vegetarian.','Today the fish is expensive.'],1,"'Recomendo' = I recommend. 'Hoje' = today."),
      ty(7,"Ask what the waiter recommends.",['O que você recomenda?','o que você recomenda?','O que voce recomenda?','o que voce recomenda?','O que recomenda?','o que recomenda?'],"O que = what. Recomenda = you recommend."),
      ty(8,"Ask 'Do you have vegetarian food?'",['Tem comida vegetariana?','tem comida vegetariana?','Tem opção vegetariana?','tem opção vegetariana?'],"Tem = do you have. Vegetariana = vegetarian."),
      ty(9,"Fill in the gap: '___ é o prato do dia?' — what is the dish of the day?",['Qual','qual'],"Qual = which / what."),
      ty(10,"Fill in the gap: '___ sobremesa?' — asking if there's dessert.",['Tem','tem'],"Tem = is there / do you have."),
    ]},

  { id:'pt-054', order:54, title:'Review A', description:"Recap of restaurant vocab, food and drink, ordering and menu questions", icon:'🔄', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'cardápio' mean?",['bill','menu','food','drink'],1,"'Cardápio' = menu."),
      mc(2,"What does 'sobremesa' mean?",['appetizer','main course','dessert','salad'],2,"'Sobremesa' = dessert."),
      mc(3,"What does 'vegetariano' mean?",['vegan','gluten-free','vegetarian','organic'],2,"'Vegetariano' = vegetarian."),
      mc(4,"The waiter asks 'Quer mais pão?' What are they asking?",['Do you want more wine?','Do you want more bread?','Is bread included?','How was the bread?'],1,"'Mais pão' = more bread."),
      mc(5,"Your ice cream arrives and it's warm. What do you say?",['Está delicioso!','O sorvete está quente.','Quero mais sobremesa.','Está muito gostoso.'],1,"Ice cream should be cold — 'quente' (warm) is the problem."),
      mc(6,"'Recomendo o vinho tinto.' What is being recommended?",['white wine','red juice','red wine','the menu'],2,"'Vinho' = wine. 'Tinto' = red."),
      ty(7,"Order water and bread. 'Water and bread, please.'",['Água e pão, por favor.','água e pão, por favor.','Agua e pao, por favor.','agua e pao, por favor.'],"Água = water. Pão = bread. E = and."),
      ty(8,"Fill in the gap: 'A ___ está muito gostosa.' — the food is very tasty.",['comida','Comida'],"Comida = food."),
      ty(9,"Ask 'Do you have vegetarian food?'",['Tem comida vegetariana?','tem comida vegetariana?','Tem opção vegetariana?','tem opção vegetariana?'],"Tem = do you have. Vegetariana = vegetarian."),
      ty(10,"Fill in the gap: 'Eu ___ a pizza.' — I want the pizza.",['quero','Quero'],"Quero = I want."),
    ]},

  { id:'pt-055', order:55, title:'Halfway Exam', description:"Ch4 so far plus greetings, polite words and hostel vocab from ch1–3", icon:'📝', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'obrigado' mean? (ch2 review)",['please','excuse me','thank you','sorry'],2,"'Obrigado' = thank you."),
      mc(2,"'Preciso de' means? (ch3 review)",['I want','I need','I have','I like'],1,"'Preciso de' = I need."),
      mc(3,"What does 'quero' mean?",['I have','I need','I want','I like'],2,"'Quero' = I want."),
      mc(4,"You arrive at a restaurant at 7pm. How do you greet the host?",['Bom dia!','Boa tarde!','Boa noite!','Olá, bom dia!'],2,"7pm is evening — 'boa noite' from chapter 1."),
      mc(5,"The waiter asks 'Quer pão?' You say yes politely. Which response is best?",['Não, obrigado.','Sim, por favor!','Desculpe, não tenho fome.','Quero a conta.'],1,"'Sim, por favor' = yes, please."),
      mc(6,"You knock someone's drink over. What do you say?",['Obrigado!','Por favor!','Desculpe!','Boa noite!'],2,"'Desculpe' = sorry — from chapter 2."),
      ty(7,"Say 'I'm vegetarian. I don't eat meat.'",['Sou vegetariano. Não como carne.','sou vegetariano. não como carne.','Sou vegetariana. Não como carne.','Não como carne.','não como carne.'],"Sou vegetariano/a = I'm vegetarian. Não como carne = I don't eat meat."),
      ty(8,"Order dessert. 'I want dessert, please.'",['Eu quero sobremesa, por favor.','eu quero sobremesa, por favor.','Quero sobremesa, por favor.','quero sobremesa, por favor.'],"Quero = I want. Sobremesa = dessert."),
      ty(9,"Fill in the gap: 'A ___ está muito gostosa.' — the food is very tasty.",['comida','Comida'],"Comida = food."),
      ty(10,"Say goodbye to the restaurant staff as you leave.",['Tchau!','tchau!','Boa noite! Tchau!','boa noite! tchau!','Tchau, obrigado!','tchau, obrigado!'],"Tchau = bye. Add boa noite if it's evening."),
    ]},

  { id:'pt-056', order:56, title:'Common Dishes', description:"Meat, fish, chicken, rice and beans", icon:'🍗', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'carne' mean?",['fish','chicken','meat','beans'],2,"'Carne' = meat."),
      mc(2,"What does 'peixe' mean?",['fish','meat','chicken','shrimp'],0,"'Peixe' = fish."),
      mc(3,"What does 'frango' mean?",['lamb','beef','pork','chicken'],3,"'Frango' = chicken."),
      mc(4,"What does 'arroz' mean?",['beans','pasta','rice','bread'],2,"'Arroz' = rice."),
      mc(5,"The menu shows 'Arroz com feijão.' You know 'arroz' — what classic combination is this?",['Rice and noodles','Rice and beans','Rice and chicken','Rice and fish'],1,"'Feijão' = beans. A classic Brazilian dish."),
      mc(6,"You're vegetarian and the waiter offers 'carne, frango ou peixe'. What's the problem?",["You don't drink wine.","None of these are vegetarian.","The menu has no rice.","The waiter is too fast."],1,"Carne = meat, frango = chicken, peixe = fish — none are vegetarian."),
      ty(7,"Order chicken and rice. 'I want chicken with rice, please.'",['Eu quero frango com arroz, por favor.','eu quero frango com arroz, por favor.','Quero frango com arroz, por favor.','quero frango com arroz, por favor.'],"Frango = chicken. Arroz = rice. Com = with."),
      ty(8,"Say 'I don't eat meat.'",['Eu não como carne.','eu não como carne.','Não como carne.','não como carne.'],"Não como = I don't eat. Carne = meat."),
      ty(9,"Fill in the gap: 'O ___ está grelhado.' — the fish is grilled.",['peixe','Peixe'],"Peixe = fish."),
      ty(10,"Fill in the gap: 'Eu prefiro ___ à carne.' — I prefer fish to meat.",['peixe','Peixe'],"Peixe = fish."),
    ]},

  { id:'pt-057', order:57, title:'Breakfast', description:"Eggs, fruit, toast and milk — start the Roman day right", icon:'🍳', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'ovo' mean?",['toast','egg','fruit','milk'],1,"'Ovo' = egg."),
      mc(2,"What does 'fruta' mean?",['vegetable','dessert','fruit','salad'],2,"'Fruta' = fruit."),
      mc(3,"What does 'torrada' mean?",['pancake','waffle','toast','biscuit'],2,"'Torrada' = toast."),
      mc(4,"'Leite' means?",['water','juice','milk','coffee'],2,"'Leite' = milk."),
      mc(5,"The waiter brings something white to put in your coffee. What is it?",['suco','fruta','leite','torrada'],2,"'Leite' = milk — white and goes in coffee."),
      mc(6,"Breakfast includes 'ovos, frutas e torradas.' Which of these is NOT on the list?",['eggs','fruits','toast','cheese'],3,"Ovos = eggs, frutas = fruits, torradas = toast. Cheese (queijo) is not mentioned."),
      ty(7,"Ask what the breakfast includes.",['O que inclui o café da manhã?','o que inclui o café da manhã?','O que tem no café da manhã?','o que tem no café da manhã?'],"O que tem = what is there. Café da manhã = breakfast."),
      ty(8,"Order a coffee with milk.",['Um café com leite, por favor.','um café com leite, por favor.','Um cafe com leite, por favor.','um cafe com leite, por favor.'],"Café com leite = coffee with milk."),
      ty(9,"Fill in the gap: 'Eu quero ___ com torrada.' — I want eggs with toast.",['ovos','Ovos','ovo','Ovo'],"Ovo/ovos = egg/eggs."),
      ty(10,"Fill in the gap: 'Tem ___ frescas?' — do you have fresh fruits?",['frutas','Frutas'],"Fruta/frutas = fruit/fruits."),
    ]},

  { id:'pt-058', order:58, title:'Allergies & Preferences', description:"Without, allergy, I don't like, I prefer", icon:'⚠️', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'sem' mean?",['with','without','less','more'],1,"'Sem' = without."),
      mc(2,"What does 'alergia' mean?",['diet','preference','allergy','intolerance'],2,"'Alergia' = allergy."),
      mc(3,"'Não gosto' means?",['I like',"I don't like","I don't have","I don't want"],1,"'Não gosto' = I don't like."),
      mc(4,"'Prefiro' means?",['I need','I have','I prefer','I want'],2,"'Prefiro' = I prefer."),
      mc(5,"'Tenho alergia ao glúten.' What have you told the waiter?",['I want gluten-free bread.','I have a gluten allergy.','I prefer no gluten.',"I don't like gluten."],1,"'Tenho alergia' = I have an allergy."),
      mc(6,"You want your coffee without sugar. Which phrase do you use?",['Com açúcar, por favor.','Sem açúcar, por favor.',"Não gosto de café.",'Prefiro leite.'],1,"'Sem' = without. 'Sem açúcar' = without sugar."),
      ty(7,"Say 'I have a nut allergy.'",['Tenho alergia a nozes.','tenho alergia a nozes.','Eu tenho alergia a nozes.','eu tenho alergia a nozes.'],"Tenho alergia = I have an allergy. Nozes = nuts."),
      ty(8,"Say 'I don't like fish.'",['Não gosto de peixe.','não gosto de peixe.','Eu não gosto de peixe.','eu não gosto de peixe.'],"Não gosto de = I don't like. Peixe = fish."),
      ty(9,"Fill in the gap: 'Eu prefiro ___ carne.' — I prefer without meat.",['sem','Sem'],"Sem = without."),
      ty(10,"Fill in the gap: 'Tenho ___ ao glúten.' — I have a gluten allergy.",['alergia','Alergia'],"Alergia = allergy."),
    ]},

  { id:'pt-059', order:59, title:'At the Table', description:"Fork, knife, glass, plate and spoon", icon:'🍴', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'garfo' mean?",['knife','spoon','fork','plate'],2,"'Garfo' = fork."),
      mc(2,"What does 'faca' mean?",['fork','knife','spoon','glass'],1,"'Faca' = knife."),
      mc(3,"What does 'copo' mean?",['plate','bowl','cup','glass'],3,"'Copo' = glass."),
      mc(4,"What does 'prato' mean?",['glass','napkin','plate','tray'],2,"'Prato' = plate."),
      mc(5,"You notice a shiny item on the table for cutting your food. What is it called?",['garfo','copo','prato','faca'],3,"'Faca' = knife — the cutting utensil."),
      mc(6,"The waiter drops the utensil you use for eating pasta. Which word did they drop?",['prato','colher','copo','garfo'],3,"'Garfo' = fork — you use it to eat pasta."),
      ty(7,"Ask for a fork. 'Can I have a fork, please?'",['Posso ter um garfo, por favor?','posso ter um garfo, por favor?','Um garfo, por favor.','um garfo, por favor.'],"Garfo = fork. Por favor = please."),
      ty(8,"Ask for a glass of water.",['Um copo de água, por favor.','um copo de água, por favor.','Um copo de agua, por favor.','um copo de agua, por favor.'],"Copo = glass. Água = water."),
      ty(9,"Fill in the gap: 'O meu ___ está sujo.' — my plate is dirty.",['prato','Prato'],"Prato = plate."),
      ty(10,"Fill in the gap: 'Preciso de uma ___.' — I need a spoon.",['colher','Colher'],"Colher = spoon."),
    ]},

  { id:'pt-060', order:60, title:'Paying', description:"Bill, splitting, change and what's included — repeats ch2", icon:'💳', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'dividir' mean?",['to pay','to tip','to split / divide','to check'],2,"'Dividir' = to split or divide."),
      mc(2,"What does 'troco' mean?",['tip','bill','change','total'],2,"'Troco' = change (money returned)."),
      mc(3,"'Incluído' means?",['extra','optional','included','excluded'],2,"'Incluído' = included."),
      mc(4,"Review: 'Conta' means?",['key','room','bill','card'],2,"'Conta' = bill — from chapters 2 and 3."),
      mc(5,"Your group of four wants to pay separately. Which phrase do you use?",['Conta separada.','Uma conta juntos.','Posso pagar mais tarde?','O troco está aqui.'],0,"'Conta separada' = separate bill."),
      mc(6,"The waiter gives you €5 back after you pay. What is this?",['conta','cartão','troco','gorjeta'],2,"'Troco' = change — money back after paying."),
      ty(7,"Ask for the bill. 'The bill, please.'",['A conta, por favor.','a conta, por favor.','A conta por favor.','a conta por favor.'],"Conta = bill. Por favor = please."),
      ty(8,"Ask if service is included.",['O serviço está incluído?','o serviço está incluído?','O servico esta incluido?','o servico esta incluido?'],"Serviço = service. Incluído = included."),
      ty(9,"Fill in the gap: 'Podemos ___?' — can we split?",['dividir','Dividir'],"Dividir = to split / divide."),
      ty(10,"Fill in the gap: 'Aqui está o ___.' — here is the change.",['troco','Troco'],"Troco = change."),
    ]},

  { id:'pt-061', order:61, title:'Complimenting Food', description:"Delicious, I loved it, incredible — praise the chef", icon:'⭐', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'delicioso' mean?",['interesting','delicious','beautiful','spicy'],1,"'Delicioso' = delicious."),
      mc(2,"What does 'adorei' mean?",['I hated it','I tasted it','I loved it','I tried it'],2,"'Adorei' = I loved it."),
      mc(3,"'Incrível' means?",['terrible','incredible','average','surprising'],1,"'Incrível' = incredible."),
      mc(4,"'O melhor' means?",['the worst','the oldest','the best','the most expensive'],2,"'O melhor' = the best."),
      mc(5,"The chef asks 'Gostou da comida?' You loved it. Which is the best reply?",['Foi horrível.','Adorei! Estava delicioso.','Estava frio.','Não gostei.'],1,"'Adorei' = I loved it. 'Estava delicioso' = it was delicious."),
      mc(6,"It's the best pasta you've ever had. Which phrase does NOT fit?",['Estava delicioso!','Adorei!','O melhor que já comi!','Estava muito frio.'],3,"'Muito frio' = very cold — not a compliment."),
      ty(7,"Say 'It was delicious!'",['Estava delicioso!','estava delicioso!','Foi delicioso!','foi delicioso!'],"Estava = it was. Delicioso = delicious."),
      ty(8,"Say 'I loved it. Very good!'",['Adorei. Muito bom!','adorei. muito bom!','Adorei! Muito bom!','Adorei, muito bom!'],"Adorei = I loved it. Muito bom = very good."),
      ty(9,"Fill in the gap: 'Foi o ___ restaurante!' — it was the best restaurant!",['melhor','Melhor'],"O melhor = the best."),
      ty(10,"Fill in the gap: 'A sobremesa foi ___!' — the dessert was incredible!",['incrível','incrivel','Incrível','Incrivel'],"Incrível = incredible."),
    ]},

  { id:'pt-062', order:62, title:'Restaurant Problems', description:"Wrong dishes, long waits and swapping orders", icon:'😤', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'errado' mean?",['right','wrong','lost','broken'],1,"'Errado' = wrong."),
      mc(2,"What does 'demorar' mean?",['to arrive','to take a long time','to forget','to ask'],1,"'Demorar' = to take a long time / to delay."),
      mc(3,"Review: 'Trocar' means?",['to pay','to wait','to exchange / swap','to forget'],2,"'Trocar' = to exchange / swap."),
      mc(4,"'Este não é o meu prato.' What is the problem?",['This plate is dirty.','This is not my dish.','This is too expensive.','This dish is cold.'],1,"'Este não é o meu prato' = this is not my dish."),
      mc(5,"Your food takes 45 minutes. The waiter apologises for the 'demora.' What caused the issue?",['the bill','the wrong dish','the long wait','the cold food'],2,"'Demora' = delay / long wait."),
      mc(6,"You ordered chicken but received fish. You say...",['Está delicioso!','Este não é o meu prato. Pedi frango.','A conta, por favor.','Sem carne, por favor.'],1,"'Pedi frango' = I ordered chicken. 'Este não é o meu prato' = this is not my dish."),
      ty(7,"Tell the waiter the dish is wrong.",['Isto está errado.','isto está errado.','Isso está errado.','isso está errado.','Este prato está errado.','este prato está errado.'],"Errado = wrong. Está = is."),
      ty(8,"Ask them to swap the dish.",['Pode trocar este prato?','pode trocar este prato?','Pode trocar?','pode trocar?'],"Pode = can you. Trocar = to swap / exchange."),
      ty(9,"Fill in the gap: 'O serviço está ___.' — the service is taking a long time.",['demorando','Demorando','demorado','Demorado'],"Demorar = to take long."),
      ty(10,"Fill in the gap: 'Isto não é o que ___.' — this is not what I ordered.",['pedi','Pedi'],"Pedi = I ordered (past of pedir)."),
    ]},

  { id:'pt-063', order:63, title:'Key Verbs 4', description:"Master comer, beber, pedir and esperar", icon:'🔑', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'comer' mean?",['to drink','to taste','to eat','to cook'],2,"'Comer' = to eat."),
      mc(2,"What does 'beber' mean?",['to eat','to drink','to order','to pay'],1,"'Beber' = to drink."),
      mc(3,"'Pedir' means?",['to wait','to pay','to order / ask for','to eat'],2,"'Pedir' = to order or ask for."),
      mc(4,"'Esperar' means?",['to look','to hope','to wait','to expect'],2,"'Esperar' = to wait."),
      mc(5,"You need a moment to decide. Which phrase do you use?",['Eu quero comer agora.','Pode esperar um momento?','Eu bebi tudo.','Pedi a pizza.'],1,"'Pode esperar' = can you wait. 'Um momento' = a moment."),
      mc(6,"The sign says 'Espere aqui para ser atendido.' What does it instruct?",['Pay here first.','Wait here to be served.','Order here at the counter.','Eat here before leaving.'],1,"'Espere' = wait. 'Atendido' = served."),
      ty(7,"Say 'I want to eat pizza.'",['Eu quero comer pizza.','eu quero comer pizza.','Quero comer pizza.','quero comer pizza.'],"Quero comer = I want to eat."),
      ty(8,"Say 'I'm going to order wine.'",['Eu vou pedir vinho.','eu vou pedir vinho.','Vou pedir vinho.','vou pedir vinho.'],"Vou pedir = I'm going to order. Vinho = wine."),
      ty(9,"Fill in the gap: 'Vamos ___ juntos.' — let's eat together.",['comer','Comer'],"Comer = to eat."),
      ty(10,"Fill in the gap: 'Preciso ___ um momento.' — I need to wait a moment.",['esperar','Esperar'],"Esperar = to wait."),
    ]},

  { id:'pt-064', order:64, title:'Final Chapter Exam', description:"Comprehensive test — all of chapter 4 plus ch1–3 review", icon:'🏆', colorClass:'bg-orange-500',
    defs:[
      mc(1,"What does 'garçom' mean?",['chef','table','waiter','menu'],2,"'Garçom' = waiter."),
      mc(2,"What does 'sem' mean?",['with','without','less','more'],1,"'Sem' = without."),
      mc(3,"What does 'trocar' mean?",['to pay','to wait','to exchange / swap','to forget'],2,"'Trocar' = to exchange / swap."),
      mc(4,"You want to order a vegetarian dish. Which phrase do you use?",['Eu quero carne, por favor.','Tem opção vegetariana?','Sem frango, obrigado.','O peixe está gostoso?'],1,"'Tem opção vegetariana?' = Do you have a vegetarian option?"),
      mc(5,"The waiter brings the wrong order. What do you say?",['Estava delicioso!','Este não é o meu prato.','A conta, por favor.','Muito bom!'],1,"'Este não é o meu prato' = this is not my dish."),
      mc(6,"'Adorei!' means?",['I hated it!','I liked it!','I loved it!','I tasted it!'],2,"'Adorei!' = I loved it!"),
      ty(7,"Order for yourself and a friend. 'Pizza for me and pasta for my friend, please.'",['Uma pizza para mim e uma massa para meu amigo, por favor.','uma pizza para mim e uma massa para meu amigo, por favor.','Pizza para mim e massa para meu amigo, por favor.','pizza para mim e massa para meu amigo, por favor.'],"Para mim = for me. Para meu amigo = for my friend."),
      ty(8,"Ask for the bill and say thank you.",['A conta, por favor. Obrigado!','a conta, por favor. obrigado!','A conta, por favor. Obrigada!','A conta, obrigado!','a conta, obrigado!'],"A conta = the bill. Obrigado/a = thank you."),
      ty(9,"Fill in the gap: 'Não ___ de peixe.' — I don't like fish.",['gosto','Gosto'],"Não gosto de = I don't like."),
      ty(10,"Translate: 'The food was delicious. I loved it!'",['A comida estava deliciosa. Adorei!','a comida estava deliciosa. adorei!','A comida foi deliciosa. Adorei!','A comida estava deliciosa, adorei!'],"Estava deliciosa = was delicious. Adorei = I loved it."),
    ]},

  // ════════════════════════════════════════════════════════════════════════════
  // CHAPTER 5 — Shopping Basics, Amsterdam  (pt-065 … pt-080)
  // ════════════════════════════════════════════════════════════════════════════

  { id:'pt-065', order:65, title:'Shopping Vocab', description:"Shop, buy, price and money — first words in the market", icon:'🛍️', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'loja' mean?",['market','shop / store','price','mall'],1,"'Loja' = shop or store."),
      mc(2,"What does 'preço' mean?",['size','price','discount','total'],1,"'Preço' = price."),
      mc(3,"What does 'quanto' mean?",['which','when','how much','how many'],2,"'Quanto' = how much."),
      mc(4,"'Dinheiro' means? (ch2 review)",['card','cash / money','coin','bill'],1,"'Dinheiro' = cash / money — from chapter 2."),
      mc(5,"You walk into a store and see a tag on a jacket. Which word is on the tag?",['loja','comprar','preço','tamanho'],2,"'Preço' = price — what's on a price tag."),
      mc(6,"A vendor calls 'Tudo a dois euros!' You want to know the price of a specific item. What do you ask?",['Onde fica a loja?','Quanto custa isto?','Posso comprar aqui?','Tem dinheiro?'],1,"'Quanto custa?' = How much does it cost?"),
      ty(7,"Ask 'How much does this cost?'",['Quanto custa isto?','quanto custa isto?','Quanto custa?','quanto custa?','Quanto custa isso?','quanto custa isso?'],"Quanto custa = how much does it cost."),
      ty(8,"Say 'I want to buy this.'",['Eu quero comprar isto.','eu quero comprar isto.','Quero comprar isto.','quero comprar isto.','Eu quero comprar isso.','eu quero comprar isso.'],"Quero comprar = I want to buy."),
      ty(9,"Fill in the gap: 'O ___ é muito alto.' — the price is very high.",['preço','Preço'],"Preço = price."),
      ty(10,"Fill in the gap: 'Não tenho ___.' — I don't have cash.",['dinheiro','Dinheiro'],"Dinheiro = cash / money."),
    ]},

  { id:'pt-066', order:66, title:'Numbers & Prices', description:"One, two, ten, hundred, thousand — count your euros", icon:'🔢', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'dez' mean?",['five','eight','ten','twelve'],2,"'Dez' = ten."),
      mc(2,"What does 'cem' mean?",['ten','fifty','hundred','thousand'],2,"'Cem' = hundred."),
      mc(3,"What does 'mil' mean?",['hundred','thousand','million','ten'],1,"'Mil' = thousand."),
      mc(4,"The price tag says 'Dois euros.' How much does it cost?",['one euro','two euros','ten euros','twenty euros'],1,"'Dois' = two."),
      mc(5,"You want three of the same item. Which number do you say?",['dois','três','quatro','cinco'],1,"'Três' = three."),
      mc(6,"'Cem euros por kilo.' This seems expensive. Which word describes it?",['barato','mil','caro','preço'],2,"'Caro' = expensive — from chapter 3."),
      ty(7,"Tell the vendor you want two. 'Two, please.'",['Dois, por favor.','dois, por favor.','Duas, por favor.','duas, por favor.'],"Dois/duas = two (masculine/feminine)."),
      ty(8,"Say 'It costs ten euros.'",['Custa dez euros.','custa dez euros.','É dez euros.','é dez euros.'],"Custa = it costs. Dez = ten."),
      ty(9,"Fill in the gap: 'São ___ euros.' — it's one hundred euros.",['cem','Cem'],"Cem = hundred."),
      ty(10,"Fill in the gap: 'Quero ___ camisas.' — I want three shirts.",['três','Três','tres','Tres'],"Três = three."),
    ]},

  { id:'pt-067', order:67, title:'Clothes & Sizes', description:"Shirts, sizes and large, medium, small", icon:'👕', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'camisa' mean?",['shoes','shirt','jacket','trousers'],1,"'Camisa' = shirt."),
      mc(2,"What does 'tamanho' mean?",['colour','brand','size','style'],2,"'Tamanho' = size."),
      mc(3,"'Grande' means?",['small','medium','large / big','extra large'],2,"'Grande' = large / big."),
      mc(4,"'Médio' means?",['large','small','medium','extra'],2,"'Médio' = medium."),
      mc(5,"The shirt fits perfectly — not too big, not too small. Which size is it?",['pequeno','médio','grande','enorme'],1,"'Médio' = medium — the perfect fit."),
      mc(6,"You try on a jacket and it's too small. What do you ask?",['Tem no tamanho grande?','Qual é o preço?','Posso devolver?','Tem outro?'],0,"'Tem no tamanho grande?' = Do you have it in large?"),
      ty(7,"Ask 'Do you have this in medium?'",['Tem no tamanho médio?','tem no tamanho médio?','Tem no tamanho medio?','tem no tamanho medio?','Tem em médio?','tem em médio?'],"Tem = do you have. Tamanho médio = medium size."),
      ty(8,"Ask if a shirt comes in large.",['Tem esta camisa no tamanho grande?','tem esta camisa no tamanho grande?','Tem no tamanho grande?','tem no tamanho grande?'],"Esta camisa = this shirt. Tamanho grande = large size."),
      ty(9,"Fill in the gap: 'Esta ___ é muito grande.' — this shirt is too big.",['camisa','Camisa'],"Camisa = shirt."),
      ty(10,"Fill in the gap: 'Qual é o seu ___?' — what is your size?",['tamanho','Tamanho'],"Tamanho = size."),
    ]},

  { id:'pt-068', order:68, title:'Souvenirs', description:"Gifts, memories and beautiful handmade objects", icon:'🎁', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'presente' mean?",['now / present','gift','souvenir','card'],1,"'Presente' = gift."),
      mc(2,"What does 'lembrança' mean?",['memory / souvenir','gift','photo','story'],0,"'Lembrança' = souvenir / memory."),
      mc(3,"'Bonito' means?",['expensive','ugly','beautiful / nice','interesting'],2,"'Bonito' = beautiful / nice."),
      mc(4,"'Artesanal' means?",['imported','digital','handmade / artisan','cheap'],2,"'Artesanal' = handmade / artisan."),
      mc(5,"You want to buy something to remind you of Amsterdam. Which word describes it?",['camisa','lembrança','tamanho','preço'],1,"'Lembrança' = souvenir / memory."),
      mc(6,"'Este é único e artesanal.' What makes this item special?",['It is cheap and colourful.','It is one-of-a-kind and handmade.','It is imported and branded.','It is large and cheap.'],1,"'Único' = unique. 'Artesanal' = handmade."),
      ty(7,"Ask 'Is this a good gift?'",['Isto é um bom presente?','isto é um bom presente?','É um bom presente?','é um bom presente?','Isso é um bom presente?','isso é um bom presente?'],"Bom presente = good gift."),
      ty(8,"Say 'This is very beautiful.'",['Isto é muito bonito.','isto é muito bonito.','Isso é muito bonito.','isso é muito bonito.','É muito bonito.','é muito bonito.'],"Muito bonito = very beautiful."),
      ty(9,"Fill in the gap: 'Eu quero comprar um ___.' — I want to buy a gift.",['presente','Presente'],"Presente = gift."),
      ty(10,"Fill in the gap: 'Este objeto é ___.' — this object is unique.",['único','Único','unico','Unico'],"Único = unique."),
    ]},

  { id:'pt-069', order:69, title:'Asking in a Shop', description:"Can I see, I'm looking for, can I help you?", icon:'🤝', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'posso ver' mean?",['Can I buy','Can I try','Can I see','Can I have'],2,"'Posso ver' = can I see."),
      mc(2,"What does 'procuro' mean?",['I find',"I'm looking for",'I want','I buy'],1,"'Procuro' = I'm looking for."),
      mc(3,"'Posso ajudar?' What is the assistant offering?",['Can I sell you this?','Can I help you?','Can I show you?','Can I wrap this?'],1,"'Posso ajudar?' = Can I help you?"),
      mc(4,"'Onde fica a loja?' means? (ch3 review)",['When does the shop open?','What does the shop sell?','Where is the shop?','How big is the shop?'],2,"'Onde fica' = where is."),
      mc(5,"You walk into a shop looking for a specific item. Which phrase do you use first?",['A conta, por favor.','Procuro uma camisa azul.','Eu tenho uma reserva.','Posso ver o cardápio?'],1,"'Procuro' = I'm looking for."),
      mc(6,"You see a beautiful vase on the shelf. Which phrase do you use to look at it?",['Posso ver este vaso?','Quanto custa o vinho?','Onde fica o banheiro?','Tem um quarto disponível?'],0,"'Posso ver?' = Can I see / look at it?"),
      ty(7,"Ask 'Can I see this, please?'",['Posso ver isto, por favor?','posso ver isto, por favor?','Posso ver?','posso ver?','Posso ver isso, por favor?','posso ver isso, por favor?'],"Posso ver = can I see. Por favor = please."),
      ty(8,"Say 'I'm looking for a gift.'",['Procuro um presente.','procuro um presente.','Estou procurando um presente.','estou procurando um presente.'],"Procuro = I'm looking for. Presente = gift."),
      ty(9,"Fill in the gap: '___ ajudar?' — can I help? (the assistant asks)",['Posso','posso'],"Posso = can I. Ajudar = to help."),
      ty(10,"Fill in the gap: 'Onde ___ a loja de lembranças?' — where is the souvenir shop?",['fica','Fica'],"Onde fica = where is. From chapter 3."),
    ]},

  { id:'pt-070', order:70, title:'Review A', description:"Recap of shopping vocab, numbers, clothes, souvenirs and shop phrases", icon:'🔄', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'preço' mean?",['size','price','discount','total'],1,"'Preço' = price."),
      mc(2,"What does 'tamanho' mean?",['colour','brand','size','style'],2,"'Tamanho' = size."),
      mc(3,"What does 'presente' mean?",['now / present','gift','souvenir','card'],1,"'Presente' = gift."),
      mc(4,"You want to know how much something costs. What do you ask?",['Quanto pesa?','Quanto custa?','Quanto tempo?','Quanto falta?'],1,"'Quanto custa?' = How much does it cost?"),
      mc(5,"The shop assistant offers to help. What do they say?",['Tem desconto?','Posso ajudar?','Quanto custa?','Onde fica?'],1,"'Posso ajudar?' = Can I help you?"),
      mc(6,"'Bonito' means?",['expensive','ugly','beautiful / nice','interesting'],2,"'Bonito' = beautiful / nice."),
      ty(7,"Ask for a shirt in large.",['Tem esta camisa no tamanho grande?','tem esta camisa no tamanho grande?','Tem no tamanho grande?','tem no tamanho grande?'],"Esta camisa = this shirt. Tamanho grande = large size."),
      ty(8,"Fill in the gap: 'O ___ é dez euros.' — the price is ten euros.",['preço','Preço'],"Preço = price."),
      ty(9,"Ask 'Can I see this gift?'",['Posso ver este presente?','posso ver este presente?','Posso ver?','posso ver?'],"Posso ver = can I see. Presente = gift."),
      ty(10,"Fill in the gap: 'Procuro uma ___.' — I'm looking for a shirt.",['camisa','Camisa'],"Camisa = shirt."),
    ]},

  { id:'pt-071', order:71, title:'Halfway Exam', description:"Ch5 so far plus greetings, food and hostel words from ch1–4", icon:'📝', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'obrigado' mean? (ch2 review)",['please','excuse me','thank you','sorry'],2,"'Obrigado' = thank you."),
      mc(2,"'Gostoso' means? (ch4 review)",['spicy','tasty / delicious','salty','cold'],1,"'Gostoso' = tasty."),
      mc(3,"'Preciso de' means? (ch3 review)",['I want','I need','I have','I like'],1,"'Preciso de' = I need."),
      mc(4,"You greet a shop owner at 10am. What do you say?",['Boa noite!','Boa tarde!','Bom dia!','Olá, boa noite!'],2,"'Bom dia' = good morning — 10am is morning."),
      mc(5,"A vendor says 'Boa tarde! Posso ajudar?' and it's 2pm. What greeting do you give back?",['Bom dia!','Boa tarde!','Boa noite!','Tchau!'],1,"'Boa tarde' = good afternoon — it's 2pm."),
      mc(6,"You want to buy a souvenir but it's very expensive. Which word describes it?",['barato','grátis','caro','bonito'],2,"'Caro' = expensive — from chapter 3."),
      ty(7,"Greet the shop owner at 9am.",['Bom dia!','bom dia!','Bom dia','bom dia'],"Bom dia = good morning."),
      ty(8,"Ask how much a souvenir costs.",['Quanto custa esta lembrança?','quanto custa esta lembrança?','Quanto custa?','quanto custa?','Quanto custa a lembrança?','quanto custa a lembrança?'],"Quanto custa = how much does it cost. Lembrança = souvenir."),
      ty(9,"Tell the vendor you don't have cash, only card.",['Não tenho dinheiro, só cartão.','não tenho dinheiro, só cartão.','Nao tenho dinheiro, so cartao.','não tenho dinheiro, só cartão'],"Dinheiro = cash. Só = only. Cartão = card."),
      ty(10,"Say 'Thank you very much, goodbye!'",['Muito obrigado! Tchau!','muito obrigado! tchau!','Muito obrigada! Tchau!','Muito obrigado, tchau!','muito obrigado, tchau!'],"Muito obrigado = thank you very much. Tchau = bye."),
    ]},

  { id:'pt-072', order:72, title:'Market Vocab', description:"Fairs, vendors, fresh products and stalls", icon:'🏪', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'feira' mean?",['shop','fair / market','stall','price'],1,"'Feira' = market or fair."),
      mc(2,"What does 'vendedor' mean?",['customer','buyer','vendor / seller','cashier'],2,"'Vendedor' = vendor or seller."),
      mc(3,"'Produto' means?",['price','product','size','label'],1,"'Produto' = product."),
      mc(4,"'Fresco' means?",['frozen','old','fresh','expensive'],2,"'Fresco' = fresh."),
      mc(5,"You're at Amsterdam's famous flower market. The person selling flowers is called a...?",['cliente','comprador','vendedor','pagador'],2,"'Vendedor' = vendor / seller."),
      mc(6,"A sign reads 'Frutas frescas hoje!' What is being sold?",['Fresh vegetables today','Fresh fruits today','Cheap products today','New arrivals today'],1,"'Frutas frescas' = fresh fruits. 'Hoje' = today."),
      ty(7,"Ask the vendor 'Is this fresh?'",['Isto é fresco?','isto é fresco?','Isso é fresco?','isso é fresco?','É fresco?','é fresco?'],"Fresco = fresh."),
      ty(8,"Ask 'Where is the market?'",['Onde é a feira?','onde é a feira?','Onde fica a feira?','onde fica a feira?'],"Onde é/fica = where is. Feira = market."),
      ty(9,"Fill in the gap: 'A ___ começa às 8h.' — the market starts at 8am.",['feira','Feira'],"Feira = market."),
      ty(10,"Fill in the gap: 'O ___ vende flores.' — the vendor sells flowers.",['vendedor','Vendedor'],"Vendedor = vendor / seller."),
    ]},

  { id:'pt-073', order:73, title:'Comparing Items', description:"Better, worse, the same, different — find the best deal", icon:'⚖️', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'melhor' mean?",['cheaper','worse','better / best','bigger'],2,"'Melhor' = better or best."),
      mc(2,"What does 'pior' mean?",['best','worst / worse','equal','smaller'],1,"'Pior' = worse or worst."),
      mc(3,"'Igual' means?",['different','similar','equal / same','opposite'],2,"'Igual' = equal or the same."),
      mc(4,"'Diferente' means?",['same','similar','different','equal'],2,"'Diferente' = different."),
      mc(5,"You compare two jackets. One is better quality. Which word do you use?",['pior','igual','melhor','diferente'],2,"'Melhor' = better."),
      mc(6,"You pick up two identical cups — same colour, same price. Which word describes them?",['diferente','melhor','pior','iguais'],3,"'Iguais' = the same (plural of igual)."),
      ty(7,"Say 'This one is better.'",['Este é melhor.','este é melhor.','Este é o melhor.','este é o melhor.','Esse é melhor.','esse é melhor.'],"Melhor = better / best."),
      ty(8,"Say 'This is different.'",['Este é diferente.','este é diferente.','Isto é diferente.','isso é diferente.'],"Diferente = different."),
      ty(9,"Fill in the gap: 'Esta camisa é ___ que aquela.' — this shirt is better than that one.",['melhor','Melhor'],"Melhor = better."),
      ty(10,"Fill in the gap: 'Os preços são ___.' — the prices are the same.",['iguais','Iguais','igual','Igual'],"Iguais / igual = the same / equal."),
    ]},

  { id:'pt-074', order:74, title:'Colours', description:"Blue, red, green, yellow, black and white", icon:'🎨', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'azul' mean?",['green','blue','yellow','purple'],1,"'Azul' = blue."),
      mc(2,"What does 'vermelho' mean?",['orange','pink','red','brown'],2,"'Vermelho' = red."),
      mc(3,"'Verde' means?",['blue','purple','green','grey'],2,"'Verde' = green."),
      mc(4,"'Amarelo' means?",['orange','yellow','green','red'],1,"'Amarelo' = yellow."),
      mc(5,"The Dutch flag has red, white and blue stripes. Which word describes the bottom stripe?",['azul','verde','vermelho','amarelo'],0,"'Azul' = blue — the bottom stripe of the Dutch flag."),
      mc(6,"You want a shirt the colour of the clear sky. Which colour do you ask for?",['vermelho','preto','azul','amarelo'],2,"'Azul' = blue — the colour of a clear sky."),
      ty(7,"Ask for a shirt in blue. 'Do you have this in blue?'",['Tem em azul?','tem em azul?','Tem no azul?','tem no azul?','Tem esta camisa em azul?','tem esta camisa em azul?'],"Tem em = do you have in. Azul = blue."),
      ty(8,"Say 'I want a green bag.'",['Eu quero uma bolsa verde.','eu quero uma bolsa verde.','Quero uma bolsa verde.','quero uma bolsa verde.'],"Verde = green. Bolsa = bag."),
      ty(9,"Fill in the gap: 'Eu prefiro a camisa ___.' — I prefer the yellow shirt.",['amarela','Amarela','amarelo','Amarelo'],"Amarela/o = yellow."),
      ty(10,"Fill in the gap: 'Tem em ___?' — do you have it in black?",['preto','Preto'],"Preto = black."),
    ]},

  { id:'pt-075', order:75, title:'Paying', description:"Discount, receipt and change — repeats ch2 card and cash words", icon:'💳', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'desconto' mean?",['tax','total','discount','receipt'],2,"'Desconto' = discount."),
      mc(2,"What does 'recibo' mean?",['bill','receipt','change','tax'],1,"'Recibo' = receipt."),
      mc(3,"Review: 'Troco' means? (ch4)",['bill','card','change','discount'],2,"'Troco' = change — from chapter 4."),
      mc(4,"'Dou um desconto de 10%.' What are they offering?",['A 10% tax','A 10% tip','A 10% discount','A 10% receipt'],2,"'Desconto de 10%' = 10% discount."),
      mc(5,"You pay €50 for something that costs €30. What is the 'troco'?",['€10','€20','€30','€50'],1,"€50 - €30 = €20. The change is €20."),
      mc(6,"You want proof of purchase. What do you ask for?",['desconto','troco','recibo','cartão'],2,"'Recibo' = receipt — proof of purchase."),
      ty(7,"Ask for a receipt.",['Posso ter um recibo, por favor?','posso ter um recibo, por favor?','Um recibo, por favor.','um recibo, por favor.'],"Recibo = receipt. Por favor = please."),
      ty(8,"Ask for a discount.",['Tem desconto?','tem desconto?','Há desconto?','há desconto?'],"Tem desconto = is there a discount?"),
      ty(9,"Fill in the gap: 'Posso pagar com ___?' — can I pay by card?",['cartão','Cartão'],"Cartão = card."),
      ty(10,"Fill in the gap: 'O ___ é de cinco euros.' — the change is five euros.",['troco','Troco'],"Troco = change."),
    ]},

  { id:'pt-076', order:76, title:'Problems with Purchases', description:"Return, damaged, wrong size — handle shop problems confidently", icon:'🔄', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'devolver' mean?",['to exchange','to return / give back','to pay','to lose'],1,"'Devolver' = to return or give back."),
      mc(2,"'Estragado' means?",['wrong','expensive','damaged / broken','old'],2,"'Estragado' = damaged or broken."),
      mc(3,"Review: 'Errado' means? (ch4)",['right','wrong','broken','missing'],1,"'Errado' = wrong."),
      mc(4,"You bought a shirt and it has a hole. Which word describes it?",['errado','pequeno','estragado','caro'],2,"'Estragado' = damaged."),
      mc(5,"You received the wrong size. Which phrase do you use?",['Posso devolver? O tamanho está errado.','Adorei! Está ótimo.','Quero comprar mais.','O desconto é bom.'],0,"'Devolver' = return. 'Tamanho está errado' = size is wrong."),
      mc(6,"The item broke immediately. What do you say at the shop?",['Está delicioso!','Está estragado. Posso trocar?','É muito bonito.',"Não preciso de nada."],1,"'Estragado' = broken. 'Posso trocar?' = can I exchange it?"),
      ty(7,"Say 'I want to return this.'",['Eu quero devolver isto.','eu quero devolver isto.','Quero devolver isto.','quero devolver isto.','Quero devolver isso.','quero devolver isso.'],"Devolver = to return. Isto/isso = this."),
      ty(8,"Say 'This is damaged.'",['Isto está estragado.','isto está estragado.','Isso está estragado.','isso está estragado.','Está estragado.','está estragado.'],"Estragado = damaged. Está = is."),
      ty(9,"Fill in the gap: 'Posso ___ este item?' — can I return this item?",['devolver','Devolver'],"Devolver = to return."),
      ty(10,"Fill in the gap: 'O tamanho está ___.' — the size is wrong.",['errado','Errado'],"Errado = wrong."),
    ]},

  { id:'pt-077', order:77, title:'Bargaining', description:"Lower the price, final offer, accept the deal", icon:'🤝', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'pode baixar' mean?",['Can you show me','Can you lower it','Can you wrap it','Can you exchange it'],1,"'Pode baixar' = can you lower it."),
      mc(2,"What does 'último preço' mean?",['first price','best price','last / final price','market price'],2,"'Último preço' = last or final price."),
      mc(3,"'Aceito' means?",['I refuse','I want','I accept','I offer'],2,"'Aceito' = I accept."),
      mc(4,"'Negociar' means?",['to sell','to buy','to negotiate','to compare'],2,"'Negociar' = to negotiate."),
      mc(5,"A vendor asks €20. You think €15 is fair. You say...",['Aceito vinte euros.','Pode baixar para quinze?','Está estragado.','Não gosto.'],1,"'Pode baixar para quinze?' = Can you lower it to fifteen?"),
      mc(6,"'Quinze euros é meu último preço.' What does this mean?",['Fifteen euros is the first price.','Fifteen euros is the final price.','Fifteen euros is too expensive.','Fifteen euros is the discount.'],1,"'Último preço' = final price — they won't go lower."),
      ty(7,"Ask 'Can you lower the price?'",['Pode baixar o preço?','pode baixar o preço?','Pode baixar?','pode baixar?'],"Pode baixar = can you lower. O preço = the price."),
      ty(8,"Accept the deal. 'I accept. I'll take it.'",['Aceito. Eu levo.','aceito. eu levo.','Aceito!','aceito!','Eu aceito.','eu aceito.'],"Aceito = I accept. Levo = I'll take it."),
      ty(9,"Fill in the gap: 'Vamos ___.' — let's negotiate.",['negociar','Negociar'],"Negociar = to negotiate."),
      ty(10,"Fill in the gap: 'Qual é o ___ preço?' — what is the final price?",['último','Último','ultimo','Ultimo'],"Último = last / final."),
    ]},

  { id:'pt-078', order:78, title:'Finding Your Way', description:"Near, far, left, right — navigate Amsterdam — repeats ch1 / ch3", icon:'🗺️', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'perto' mean?",['far','near','straight','opposite'],1,"'Perto' = near."),
      mc(2,"What does 'longe' mean?",['near','close','far','around'],2,"'Longe' = far."),
      mc(3,"'Direita' means?",['left','straight','right','back'],2,"'Direita' = right."),
      mc(4,"'Esquerda' means?",['right','left','straight','forward'],1,"'Esquerda' = left."),
      mc(5,"A passerby says 'Está perto — só dois minutos a pé.' Is the destination close or far?",['Far — take a taxi','Close — just two minutes on foot','Upstairs — take the lift','Across the river'],1,"'Perto' = near. 'Dois minutos a pé' = two minutes on foot."),
      mc(6,"The sign says 'Vire à direita.' Which way do you go?",['Left','Straight ahead','Right','Back'],2,"'Direita' = right."),
      ty(7,"Ask 'Is the market far from here?'",['A feira está longe daqui?','a feira está longe daqui?','O mercado está longe?','o mercado está longe?','É longe daqui?','é longe daqui?'],"Longe = far. Daqui = from here."),
      ty(8,"Say 'Turn left.'",['Vire à esquerda.','vire à esquerda.','Vire a esquerda.','vire a esquerda.'],"Vire = turn. À esquerda = to the left."),
      ty(9,"Fill in the gap: 'A loja fica ___.' — the shop is nearby.",['perto','Perto'],"Perto = nearby / near."),
      ty(10,"Fill in the gap: 'Vire à ___.' — turn right.",['direita','Direita'],"Direita = right."),
    ]},

  { id:'pt-079', order:79, title:'Key Verbs 5', description:"Master comprar, pagar, trocar and escolher", icon:'🔑', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'comprar' mean?",['to sell','to buy','to find','to choose'],1,"'Comprar' = to buy."),
      mc(2,"What does 'escolher' mean?",['to pay','to want','to choose','to look'],2,"'Escolher' = to choose."),
      mc(3,"Review: 'Pagar' means? (ch2)",['to buy','to sell','to pay','to give'],2,"'Pagar' = to pay — from chapter 2."),
      mc(4,"Review: 'Trocar' means? (ch3)",['to pay','to exchange','to return','to choose'],1,"'Trocar' = to exchange — from chapter 3."),
      mc(5,"You're in a shop and can't decide between two bags. Which verb describes what you're doing?",['pagar','comprar','trocar','escolher'],3,"'Escolher' = to choose."),
      mc(6,"'Pode escolher qualquer um.' What are you being told?",['You must pay first.','You can choose any one.','You can exchange it later.','You need to buy two.'],1,"'Pode escolher qualquer um' = you can choose any one."),
      ty(7,"Say 'I want to buy a souvenir.'",['Eu quero comprar uma lembrança.','eu quero comprar uma lembrança.','Quero comprar uma lembrança.','quero comprar uma lembrança.'],"Comprar = to buy. Lembrança = souvenir."),
      ty(8,"Say 'I chose this one.'",['Eu escolhi este.','eu escolhi este.','Escolhi este.','escolhi este.','Eu escolhi isso.','eu escolhi isso.'],"Escolhi = I chose (past of escolher)."),
      ty(9,"Fill in the gap: 'Vou ___ com cartão.' — I'm going to pay by card.",['pagar','Pagar'],"Pagar = to pay."),
      ty(10,"Fill in the gap: 'Posso ___?' — can I exchange?",['trocar','Trocar'],"Trocar = to exchange."),
    ]},

  { id:'pt-080', order:80, title:'Final Chapter Exam', description:"Comprehensive test — all of chapter 5 plus ch1–4 review", icon:'🏆', colorClass:'bg-blue-500',
    defs:[
      mc(1,"What does 'loja' mean?",['market','shop / store','price','mall'],1,"'Loja' = shop / store."),
      mc(2,"What does 'desconto' mean?",['tax','total','discount','receipt'],2,"'Desconto' = discount."),
      mc(3,"What does 'escolher' mean?",['to pay','to want','to choose','to look'],2,"'Escolher' = to choose."),
      mc(4,"You want to know the price of a jacket. What do you ask?",['Tem no tamanho grande?','Quanto custa esta jaqueta?','Posso devolver?','É bonito?'],1,"'Quanto custa' = how much does it cost. 'Jaqueta' = jacket."),
      mc(5,"'Posso ajudar?' What is the assistant saying?",['Can I sell you this?','Can I help you?','Can I show you the price?','Can I wrap this?'],1,"'Posso ajudar?' = Can I help you?"),
      mc(6,"You've bought a damaged item. What do you say?",['Está delicioso!','É muito bonito.','Está estragado. Posso trocar?',"Não preciso de nada."],2,"'Estragado' = damaged. 'Posso trocar?' = can I exchange it?"),
      ty(7,"Ask for the shirt in your size. 'Do you have this shirt in medium?'",['Tem esta camisa no tamanho médio?','tem esta camisa no tamanho médio?','Tem no tamanho médio?','tem no tamanho médio?','Tem esta camisa no tamanho medio?','tem esta camisa no tamanho medio?'],"Esta camisa = this shirt. Tamanho médio = medium size."),
      ty(8,"Say you're looking for a gift for your friend.",['Procuro um presente para meu amigo.','procuro um presente para meu amigo.','Estou procurando um presente para meu amigo.','estou procurando um presente para meu amigo.'],"Procuro = I'm looking for. Presente = gift. Para meu amigo = for my friend."),
      ty(9,"Fill in the gap: 'Não tenho ___, só ___.' — I don't have cash, only card.",['dinheiro, só cartão','dinheiro, so cartao','dinheiro só cartão','dinheiro so cartao'],"Dinheiro = cash. Só = only. Cartão = card."),
      ty(10,"Translate: 'This is very beautiful. How much does it cost?'",['Isto é muito bonito. Quanto custa?','isto é muito bonito. quanto custa?','Isso é muito bonito. Quanto custa?','isso é muito bonito. quanto custa?','É muito bonito. Quanto custa?','é muito bonito. quanto custa?'],"Muito bonito = very beautiful. Quanto custa = how much does it cost."),
    ]},

]

// ─── Chapter → levelIds mapping ───────────────────────────────────────────────

const CHAPTER_LEVELS = {
  'pt-ch-003': LEVELS.filter(l => l.order >= 33 && l.order <= 48).map(l => l.id),
  'pt-ch-004': LEVELS.filter(l => l.order >= 49 && l.order <= 64).map(l => l.id),
  'pt-ch-005': LEVELS.filter(l => l.order >= 65 && l.order <= 80).map(l => l.id),
}

// ─── Write exercise JSON files ─────────────────────────────────────────────────

for (const level of LEVELS) {
  const exercises = buildExercises(level.id, level.defs)
  const num = String(level.order).padStart(3, '0')
  const path = r(`src/data/pt/exercises/level-${num}.json`)
  writeFileSync(path, JSON.stringify(exercises, null, 2))
  console.log(`✓ wrote ${path}`)
}

// ─── Update levels.json ────────────────────────────────────────────────────────

const levelsPath = r('src/data/pt/levels.json')
const levelsJson = JSON.parse(readFileSync(levelsPath, 'utf8'))

const newLevelEntries = LEVELS.map(level => ({
  id: level.id,
  languageCode: 'pt',
  order: level.order,
  title: level.title,
  description: level.description,
  icon: level.icon,
  colorClass: level.colorClass,
  completion: { minimumScore: 70, requireAllExercises: true },
  exerciseIds: level.defs.map((_, i) => {
    const order = i + 1
    return `${level.id}-ex-${String(order).padStart(3, '0')}`
  }),
}))

const merged = [...levelsJson, ...newLevelEntries]
writeFileSync(levelsPath, JSON.stringify(merged, null, 2))
console.log(`✓ updated levels.json (now ${merged.length} levels)`)

// ─── Update chapters.json ──────────────────────────────────────────────────────

const chaptersPath = r('src/data/pt/chapters.json')
const chaptersJson = JSON.parse(readFileSync(chaptersPath, 'utf8'))

for (const chapter of chaptersJson) {
  if (CHAPTER_LEVELS[chapter.id]) {
    chapter.levelIds = CHAPTER_LEVELS[chapter.id]
  }
}

writeFileSync(chaptersPath, JSON.stringify(chaptersJson, null, 2))
console.log(`✓ updated chapters.json`)

// ─── Update src/languages/pt/exercises.ts ────────────────────────────────────

const exTsPath = r('src/languages/pt/exercises.ts')
let exTs = readFileSync(exTsPath, 'utf8')

// Build new import lines
const newImports = LEVELS.map(level => {
  const num = String(level.order).padStart(3, '0')
  return `import level${num} from '../../data/pt/exercises/level-${num}.json'`
}).join('\n')

// Build new map entries
const newMapEntries = LEVELS.map(level => {
  const num = String(level.order).padStart(3, '0')
  return `  '${level.id}': level${num} as Exercise[],`
}).join('\n')

// Insert imports after last existing import (after level032 line)
exTs = exTs.replace(
  "import level032 from '../../data/pt/exercises/level-032.json'",
  `import level032 from '../../data/pt/exercises/level-032.json'\n${newImports}`
)

// Insert map entries before closing brace of exerciseMap
exTs = exTs.replace(
  "  'pt-032': level032 as Exercise[],",
  `  'pt-032': level032 as Exercise[],\n${newMapEntries}`
)

writeFileSync(exTsPath, exTs)
console.log(`✓ updated exercises.ts`)

console.log('\n🎉 Done! Chapters 3–5 generated: 48 levels, 480 exercises.')
