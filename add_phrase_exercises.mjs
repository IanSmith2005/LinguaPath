import { writeFileSync, readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const r = (...p) => resolve(__dirname, ...p)

// ─── Phrase exercise for every level ──────────────────────────────────────────
// Each entry: [levelId, prompt, acceptedAnswers[], hint]
// The script auto-detects the next exercise order from levels.json.

const PHRASES = [
  // CH1 — Arrival in Lisbon (pt-001 – pt-016)
  ['pt-001','Greet someone in the morning and say goodbye.',
    ['Bom dia! Tchau!','bom dia! tchau!','Olá! Bom dia! Tchau!','olá! bom dia! tchau!','Bom dia. Tchau.','bom dia. tchau.'],
    'Bom dia = good morning. Tchau = goodbye.'],

  ['pt-002','You stepped on someone\'s foot. Apologize, say excuse me, then thank them.',
    ['Desculpe! Com licença. Obrigado!','desculpe! com licença. obrigado!','Desculpe. Com licença. Obrigado.','desculpe. com licença. obrigado.'],
    'Desculpe = sorry. Com licença = excuse me. Obrigado = thank you.'],

  ['pt-003','You missed what someone said. Say sorry and ask them to repeat.',
    ['Desculpe, não entendo. Pode repetir?','desculpe, não entendo. pode repetir?','Não entendo. Pode repetir, por favor?','não entendo. pode repetir, por favor?'],
    'Não entendo = I don\'t understand. Pode repetir = can you repeat.'],

  ['pt-004','Introduce yourself and say it\'s a pleasure to meet someone.',
    ['Meu nome é Ana. Prazer em conhecer você!','meu nome é ana. prazer em conhecer você!','Me chamo João. Prazer!','me chamo joão. prazer!','Meu nome é João. Prazer!','meu nome é joão. prazer!'],
    'Meu nome é = my name is. Prazer = pleasure / nice to meet you.'],

  ['pt-005','Say you\'re from Brazil and that you\'re a tourist.',
    ['Sou do Brasil. Sou turista.','sou do brasil. sou turista.','Sou brasileiro. Estou aqui como turista.','sou brasileiro. estou aqui como turista.','Sou brasileira. Sou turista.','sou brasileira. sou turista.'],
    'Sou do Brasil = I\'m from Brazil. Turista = tourist.'],

  ['pt-006','Put it all together: greet someone, give your name, and say where you\'re from.',
    ['Olá! Meu nome é Ana. Sou do Brasil.','olá! meu nome é ana. sou do brasil.','Bom dia! Sou João. Sou de Portugal.','bom dia! sou joão. sou de portugal.','Olá! Me chamo Ana. Sou do Brasil.','olá! me chamo ana. sou do brasil.'],
    'Olá/bom dia + meu nome é + sou de = the perfect introduction.'],

  ['pt-007','Meet someone at the airport: greet them, introduce yourself, and ask their name.',
    ['Olá! Meu nome é Ana. Qual é o seu nome?','olá! meu nome é ana. qual é o seu nome?','Boa tarde! Me chamo João. E você?','boa tarde! me chamo joão. e você?'],
    'Qual é o seu nome? = What is your name? E você? = And you?'],

  ['pt-008','Tell a staff member you have your passport and one suitcase, and ask where the gate is.',
    ['Tenho meu passaporte e uma mala. Onde é o portão?','tenho meu passaporte e uma mala. onde é o portão?','Aqui está meu passaporte. Tenho uma mala. Onde fica o portão?','aqui está meu passaporte. tenho uma mala. onde fica o portão?'],
    'Passaporte = passport. Mala = suitcase. Onde é o portão = where is the gate.'],

  ['pt-009','Ask for directions to the exit and thank them.',
    ['Com licença, onde é a saída? Obrigado!','com licença, onde é a saída? obrigado!','Onde fica a saída? Muito obrigado!','onde fica a saída? muito obrigado!'],
    'Com licença = excuse me. Saída = exit. Obrigado = thank you.'],

  ['pt-010','Tell your travel companion your flight is boarding at gate three.',
    ['O nosso voo está embarcando no portão três.','o nosso voo está embarcando no portão três.','O voo está no portão 3.','o voo está no portão 3.','O voo embarca no portão três.','o voo embarca no portão três.'],
    'Voo = flight. Embarcando = boarding. Portão = gate.'],

  ['pt-011','Say it\'s early and you need to be at the airport now.',
    ['É cedo mas preciso estar no aeroporto agora.','é cedo mas preciso estar no aeroporto agora.','Ainda é cedo. Preciso ir ao aeroporto agora.','ainda é cedo. preciso ir ao aeroporto agora.'],
    'Cedo = early. Aeroporto = airport. Agora = now.'],

  ['pt-012','Tell someone you\'re lost and need information.',
    ['Estou perdido. Preciso de informação.','estou perdido. preciso de informação.','Estou perdido e preciso de ajuda.','estou perdido e preciso de ajuda.','Estou perdida. Preciso de ajuda.','estou perdida. preciso de ajuda.'],
    'Perdido/a = lost. Preciso de = I need. Informação = information.'],

  ['pt-013','Ask a taxi driver to take you to the hotel and ask if it\'s far.',
    ['Por favor, me leve ao hotel. É longe?','por favor, me leve ao hotel. é longe?','Quero ir ao hotel. É perto daqui?','quero ir ao hotel. é perto daqui?'],
    'Me leve ao = take me to. Longe = far. Perto = near.'],

  ['pt-014','Ask how much it costs and whether you can pay by card.',
    ['Quanto custa? Posso pagar com cartão?','quanto custa? posso pagar com cartão?','Quanto é? Posso pagar com cartão?','quanto é? posso pagar com cartão?'],
    'Quanto custa = how much. Posso pagar com cartão = can I pay by card.'],

  ['pt-015','Say you\'re going to the hotel and will arrive soon.',
    ['Eu vou ao hotel e vou chegar em breve.','eu vou ao hotel e vou chegar em breve.','Vou ao hotel. Chego em pouco tempo.','vou ao hotel. chego em pouco tempo.'],
    'Vou ao = I\'m going to. Chegar = to arrive. Em breve = soon.'],

  ['pt-016','Describe your day: you arrived in Lisbon, went to the hotel, and spoke Portuguese.',
    ['Eu cheguei em Lisboa, fui ao hotel e falei português.','eu cheguei em lisboa, fui ao hotel e falei português.','Cheguei em Lisboa, fui ao hotel e falei português.','cheguei em lisboa, fui ao hotel e falei português.'],
    'Cheguei = I arrived. Fui = I went. Falei = I spoke.'],

  // CH2 — Hotel & City (pt-017 – pt-032)
  ['pt-017','Tell the receptionist you have a reservation and ask for your room key.',
    ['Eu tenho uma reserva. A chave do quarto, por favor.','eu tenho uma reserva. a chave do quarto, por favor.','Tenho uma reserva. Pode me dar a chave?','tenho uma reserva. pode me dar a chave?'],
    'Reserva = reservation. Chave = key. Quarto = room.'],

  ['pt-018','Check in: say you\'ll stay two nights and show your passport.',
    ['Eu fico duas noites. Aqui está meu passaporte.','eu fico duas noites. aqui está meu passaporte.','Fico duas noites. Aqui está meu passaporte.','fico duas noites. aqui está meu passaporte.'],
    'Fico = I stay. Duas noites = two nights. Aqui está = here is.'],

  ['pt-019','Ask the receptionist if the room has a bathroom and a towel.',
    ['O quarto tem banheiro e toalha?','o quarto tem banheiro e toalha?','O quarto tem banheiro? Tem toalha?','o quarto tem banheiro? tem toalha?'],
    'O quarto tem = does the room have. Banheiro = bathroom. Toalha = towel.'],

  ['pt-020','Ask if breakfast is included and if there\'s wifi.',
    ['O café da manhã está incluído? Tem wifi?','o café da manhã está incluído? tem wifi?','O café da manhã é incluído? Qual é a senha do wifi?','o café da manhã é incluído? qual é a senha do wifi?'],
    'Café da manhã = breakfast. Incluído = included. Tem wifi = is there wifi.'],

  ['pt-021','Report a problem: your room is noisy and cold.',
    ['O meu quarto está com muito barulho e frio.','o meu quarto está com muito barulho e frio.','Meu quarto tem barulho e está frio.','meu quarto tem barulho e está frio.','Meu quarto tem muito barulho e está frio. Preciso de ajuda.'],
    'Barulho = noise. Frio = cold. Preciso de ajuda = I need help.'],

  ['pt-022','Ask for your room key and say you have a reservation for one night.',
    ['A chave do quarto, por favor. Tenho uma reserva para uma noite.','a chave do quarto, por favor. tenho uma reserva para uma noite.','Tenho uma reserva para uma noite. A chave, por favor.','tenho uma reserva para uma noite. a chave, por favor.'],
    'Chave = key. Reserva = reservation. Uma noite = one night.'],

  ['pt-023','Greet the receptionist, say your name, and hand over your passport.',
    ['Boa tarde! Meu nome é João. Aqui está meu passaporte.','boa tarde! meu nome é joão. aqui está meu passaporte.','Olá! Me chamo Ana. Aqui está meu passaporte.','olá! me chamo ana. aqui está meu passaporte.'],
    'Boa tarde = good afternoon. Meu nome é = my name is. Aqui está = here is.'],

  ['pt-024','Ask where the nearest shop is in the city.',
    ['Onde fica a loja mais perto?','onde fica a loja mais perto?','Onde é a loja mais próxima?','onde é a loja mais próxima?','Tem uma loja perto daqui?','tem uma loja perto daqui?'],
    'Onde fica = where is. Loja = shop. Mais perto = nearest.'],

  ['pt-025','Ask someone to show you on the map where the street is.',
    ['Pode me mostrar no mapa onde fica a rua?','pode me mostrar no mapa onde fica a rua?','Onde fica esta rua? Pode mostrar no mapa?','onde fica esta rua? pode mostrar no mapa?'],
    'Pode me mostrar = can you show me. Mapa = map. Rua = street.'],

  ['pt-026','Ask which bus goes to the city centre and buy one ticket.',
    ['Qual ônibus vai ao centro? Um bilhete, por favor.','qual ônibus vai ao centro? um bilhete, por favor.','Qual é o ônibus para o centro? Quero um bilhete.','qual é o ônibus para o centro? quero um bilhete.'],
    'Qual ônibus vai ao = which bus goes to. Bilhete = ticket.'],

  ['pt-027','Order a coffee with milk and without sugar.',
    ['Um café com leite e sem açúcar, por favor.','um café com leite e sem açúcar, por favor.','Quero um café com leite, sem açúcar.','quero um café com leite, sem açúcar.'],
    'Café com leite = coffee with milk. Sem açúcar = without sugar.'],

  ['pt-028','Ask the waiter for the menu and order water and fish.',
    ['O cardápio, por favor. Quero água e peixe.','o cardápio, por favor. quero água e peixe.','Pode trazer o cardápio? Quero peixe e água.','pode trazer o cardápio? quero peixe e água.'],
    'Cardápio = menu. Água = water. Peixe = fish.'],

  ['pt-029','Ask for the bill and say you\'d like to pay by card.',
    ['A conta, por favor. Posso pagar com cartão?','a conta, por favor. posso pagar com cartão?','A conta! Vou pagar com cartão.','a conta! vou pagar com cartão.'],
    'A conta = the bill. Posso pagar com cartão = can I pay by card.'],

  ['pt-030','Tell a local that Lisbon is beautiful and that you love travelling.',
    ['Lisboa é muito bonita. Adoro viajar!','lisboa é muito bonita. adoro viajar!','Lisboa é linda. Gosto muito de viajar.','lisboa é linda. gosto muito de viajar.'],
    'Bonita/linda = beautiful. Adoro / gosto de viajar = I love travelling.'],

  ['pt-031','Say you want to walk into the shop and see what they sell.',
    ['Quero entrar na loja e ver o que eles vendem.','quero entrar na loja e ver o que eles vendem.','Vou entrar na loja e ver.','vou entrar na loja e ver.'],
    'Entrar = to enter. Loja = shop. Ver = to see.'],

  ['pt-032','Describe your day: you walked the city, ordered coffee, and paid the bill.',
    ['Andei na cidade, pedi um café e paguei a conta.','andei na cidade, pedi um café e paguei a conta.','Eu andei pela cidade, pedi café e paguei.','eu andei pela cidade, pedi café e paguei.'],
    'Andei = I walked. Pedi = I ordered. Paguei = I paid.'],

  // CH3 — Hostel Life, Madrid (pt-033 – pt-048)
  ['pt-033','Tell the receptionist you need a bed and ask where the bathroom is.',
    ['Preciso de uma cama. Onde é o banheiro?','preciso de uma cama. onde é o banheiro?','Preciso de uma cama. Onde fica o banheiro?','preciso de uma cama. onde fica o banheiro?'],
    'Preciso de = I need. Cama = bed. Banheiro = bathroom.'],

  ['pt-034','Check in: say you have a reservation and show your passport.',
    ['Eu tenho uma reserva. Aqui está meu passaporte.','eu tenho uma reserva. aqui está meu passaporte.','Tenho uma reserva. Aqui está meu passaporte.','tenho uma reserva. aqui está meu passaporte.'],
    'Reserva = reservation. Aqui está = here is. Passaporte = passport.'],

  ['pt-035','Ask your dorm mate what time it is and if there\'s a lot of noise at night.',
    ['Que horas são? Tem muito barulho à noite?','que horas são? tem muito barulho à noite?','Que hora é? O quarto tem barulho?','que hora é? o quarto tem barulho?'],
    'Que horas são = what time is it. Barulho = noise. À noite = at night.'],

  ['pt-036','Ask if the hostel has wifi and if breakfast is free.',
    ['O hostel tem wifi? O café da manhã é grátis?','o hostel tem wifi? o café da manhã é grátis?','Tem wifi? O café da manhã é grátis?','tem wifi? o café da manhã é grátis?'],
    'Tem wifi = is there wifi. Grátis = free.'],

  ['pt-037','Tell the receptionist you need a towel and soap.',
    ['Preciso de uma toalha e sabonete.','preciso de uma toalha e sabonete.','Preciso de uma toalha e de sabonete, por favor.','preciso de uma toalha e de sabonete, por favor.'],
    'Preciso de = I need. Toalha = towel. Sabonete = soap.'],

  ['pt-038','You arrive at the hostel. Ask for a bed and check if wifi is free.',
    ['Preciso de uma cama. O wifi é grátis?','preciso de uma cama. o wifi é grátis?','Preciso de uma cama. Tem wifi grátis?','preciso de uma cama. tem wifi grátis?'],
    'Cama = bed. Wifi = wifi. Grátis = free.'],

  ['pt-039','Greet the receptionist at night, say you have a reservation, and ask for a towel.',
    ['Boa noite! Tenho uma reserva. Preciso de uma toalha.','boa noite! tenho uma reserva. preciso de uma toalha.','Boa noite. Tenho uma reserva. Preciso de toalha.','boa noite. tenho uma reserva. preciso de toalha.'],
    'Boa noite = good night. Reserva = reservation. Toalha = towel.'],

  ['pt-040','Ask a fellow traveller where they\'re from and what language they speak.',
    ['De onde você é? Que língua você fala?','de onde você é? que língua você fala?','De onde voce é? Que lingua voce fala?','de onde voce é? que lingua voce fala?'],
    'De onde você é = where are you from. Que língua você fala = what language do you speak.'],

  ['pt-041','Ask where the museum is and buy one ticket.',
    ['Onde é o museu? Uma entrada, por favor.','onde é o museu? uma entrada, por favor.','Onde fica o museu? Uma entrada, por favor.','onde fica o museu? uma entrada, por favor.'],
    'Museu = museum. Entrada = ticket / entrance.'],

  ['pt-042','Tell your friend you\'re returning late and ask the way to the hostel.',
    ['Estou voltando tarde. Qual é o caminho para o hostel?','estou voltando tarde. qual é o caminho para o hostel?','Volto tarde. Qual é o caminho para o hostel?','volto tarde. qual é o caminho para o hostel?'],
    'Voltando tarde = returning late. Caminho = way / path.'],

  ['pt-043','Tell someone you\'re lost and need help.',
    ['Estou perdido. Preciso de ajuda!','estou perdido. preciso de ajuda!','Estou perdida. Preciso de ajuda!','estou perdida. preciso de ajuda!','Estou perdido e preciso de ajuda.','estou perdido e preciso de ajuda.'],
    'Estou perdido/a = I\'m lost. Preciso de ajuda = I need help.'],

  ['pt-044','Ask for the bill and whether you can pay by card.',
    ['A conta, por favor. Posso pagar com cartão?','a conta, por favor. posso pagar com cartão?','A conta! Posso pagar com cartão?','a conta! posso pagar com cartão?'],
    'A conta = the bill. Posso pagar com cartão = can I pay by card.'],

  ['pt-045','Say you woke up early and you\'re going to shower before breakfast.',
    ['Acordei cedo. Vou tomar banho antes do café da manhã.','acordei cedo. vou tomar banho antes do café da manhã.','Acordei cedo e vou tomar banho.','acordei cedo e vou tomar banho.'],
    'Acordei cedo = I woke up early. Vou tomar banho = I\'m going to shower.'],

  ['pt-046','Say goodbye to a friend and wish them good luck on their next trip.',
    ['Tchau! Boa sorte na sua próxima viagem!','tchau! boa sorte na sua próxima viagem!','Tchau! Boa viagem! Boa sorte!','tchau! boa viagem! boa sorte!'],
    'Tchau = bye. Boa sorte = good luck. Próxima viagem = next trip.'],

  ['pt-047','Say you forgot your key but you found the hostel door.',
    ['Esqueci minha chave mas encontrei a porta.','esqueci minha chave mas encontrei a porta.','Esqueci a chave. Encontrei a porta do hostel.','esqueci a chave. encontrei a porta do hostel.'],
    'Esqueci = I forgot. Mas = but. Encontrei = I found.'],

  ['pt-048','Summarize your Madrid stay: you stayed at a hostel, met travellers, and spoke Portuguese.',
    ['Fiquei em um hostel, encontrei viajantes e falei português.','fiquei em um hostel, encontrei viajantes e falei português.','Eu fiquei em um hostel. Encontrei pessoas e falei português.','eu fiquei em um hostel. encontrei pessoas e falei português.'],
    'Fiquei = I stayed. Encontrei = I met. Falei = I spoke.'],

  // CH4 — Ordering Food, Rome (pt-049 – pt-064)
  ['pt-049','Call the waiter and ask for a table for two.',
    ['Garçom! Uma mesa para dois, por favor.','garçom! uma mesa para dois, por favor.','Garçom, por favor! Uma mesa para dois.','garçom, por favor! uma mesa para dois.'],
    'Garçom = waiter. Mesa para dois = table for two.'],

  ['pt-050','Order a glass of wine and bread.',
    ['Um vinho e pão, por favor.','um vinho e pão, por favor.','Quero um vinho e pão, por favor.','quero um vinho e pão, por favor.'],
    'Vinho = wine. Pão = bread. E = and.'],

  ['pt-051','Tell the waiter you want pizza and your friend also wants pizza.',
    ['Eu quero pizza e meu amigo também quer pizza.','eu quero pizza e meu amigo também quer pizza.','Quero a pizza. Para meu amigo também.','quero a pizza. para meu amigo também.'],
    'Também = also / too. Para meu amigo = for my friend.'],

  ['pt-052','Tell the waiter the soup is cold but the dessert is very sweet and delicious.',
    ['A sopa está fria mas a sobremesa está muito doce e gostosa.','a sopa está fria mas a sobremesa está muito doce e gostosa.','A sopa está fria. Mas a sobremesa está muito gostosa!','a sopa está fria. mas a sobremesa está muito gostosa!'],
    'Fria = cold. Mas = but. Doce = sweet. Gostosa = delicious.'],

  ['pt-053','Ask what the waiter recommends today and if there\'s a vegetarian option.',
    ['O que você recomenda hoje? Tem opção vegetariana?','o que você recomenda hoje? tem opção vegetariana?','O que recomenda? Tem comida vegetariana?','o que recomenda? tem comida vegetariana?'],
    'O que recomenda = what do you recommend. Vegetariana = vegetarian.'],

  ['pt-054','Order water and bread, then ask what the dish of the day is.',
    ['Água e pão, por favor. Qual é o prato do dia?','água e pão, por favor. qual é o prato do dia?','Quero água e pão. Qual é o prato do dia?','quero água e pão. qual é o prato do dia?'],
    'Prato do dia = dish of the day. Qual é = what is.'],

  ['pt-055','Greet the waiter in the evening, ask for the menu, and say you\'re vegetarian.',
    ['Boa noite! O cardápio, por favor. Sou vegetariano.','boa noite! o cardápio, por favor. sou vegetariano.','Boa noite. O cardápio, por favor. Não como carne.','boa noite. o cardápio, por favor. não como carne.'],
    'Cardápio = menu. Sou vegetariano/a = I\'m vegetarian.'],

  ['pt-056','Order chicken with rice and say you don\'t eat red meat.',
    ['Quero frango com arroz. Não como carne vermelha.','quero frango com arroz. não como carne vermelha.','Frango com arroz, por favor. Não gosto de carne.','frango com arroz, por favor. não gosto de carne.'],
    'Frango = chicken. Arroz = rice. Não como carne = I don\'t eat meat.'],

  ['pt-057','Order coffee with milk, eggs and toast for breakfast.',
    ['Um café com leite, ovos e torrada, por favor.','um café com leite, ovos e torrada, por favor.','Quero café com leite, ovos e torrada.','quero café com leite, ovos e torrada.'],
    'Café com leite = coffee with milk. Ovos = eggs. Torrada = toast.'],

  ['pt-058','Tell the waiter you have a nut allergy and prefer food without meat.',
    ['Tenho alergia a nozes e prefiro comida sem carne.','tenho alergia a nozes e prefiro comida sem carne.','Tenho alergia a nozes. Prefiro sem carne.','tenho alergia a nozes. prefiro sem carne.'],
    'Alergia = allergy. Nozes = nuts. Sem carne = without meat.'],

  ['pt-059','Ask for a fork and a glass of water.',
    ['Preciso de um garfo e um copo de água, por favor.','preciso de um garfo e um copo de água, por favor.','Um garfo e um copo de água, por favor.','um garfo e um copo de água, por favor.'],
    'Garfo = fork. Copo de água = glass of water.'],

  ['pt-060','Ask for the bill and whether you can split it.',
    ['A conta, por favor. Podemos dividir?','a conta, por favor. podemos dividir?','A conta! Podemos dividir a conta?','a conta! podemos dividir a conta?'],
    'A conta = the bill. Podemos dividir = can we split.'],

  ['pt-061','Tell the chef the food was incredible and the best you\'ve ever had.',
    ['A comida foi incrível! Foi o melhor que já comi.','a comida foi incrível! foi o melhor que já comi.','Estava delicioso! O melhor que já comi.','estava delicioso! o melhor que já comi.'],
    'Incrível = incredible. O melhor que já comi = the best I\'ve ever eaten.'],

  ['pt-062','Tell the waiter the dish is wrong and ask them to swap it.',
    ['Este prato está errado. Pode trocar, por favor?','este prato está errado. pode trocar, por favor?','Isto não é o que pedi. Pode trocar?','isto não é o que pedi. pode trocar?'],
    'Errado = wrong. Pode trocar = can you swap it.'],

  ['pt-063','Say you want to eat pizza and drink wine while you wait for your friend.',
    ['Quero comer pizza e beber vinho enquanto espero meu amigo.','quero comer pizza e beber vinho enquanto espero meu amigo.','Vou comer pizza e beber vinho. Vou esperar meu amigo.','vou comer pizza e beber vinho. vou esperar meu amigo.'],
    'Comer = to eat. Beber = to drink. Esperar = to wait.'],

  ['pt-064','Summarize your Rome dinner: you ordered fish, it was delicious, and you paid by card.',
    ['Pedi peixe, estava delicioso e paguei com cartão.','pedi peixe, estava delicioso e paguei com cartão.','Pedi o peixe. Foi delicioso! Paguei com cartão.','pedi o peixe. foi delicioso! paguei com cartão.'],
    'Pedi = I ordered. Estava delicioso = it was delicious. Paguei = I paid.'],

  // CH5 — Shopping Basics, Amsterdam (pt-065 – pt-080)
  ['pt-065','Ask how much this costs and say you want to buy it.',
    ['Quanto custa isto? Eu quero comprar.','quanto custa isto? eu quero comprar.','Quanto custa? Quero comprar.','quanto custa? quero comprar.'],
    'Quanto custa = how much does it cost. Quero comprar = I want to buy.'],

  ['pt-066','Ask for three items and say the price is too high.',
    ['Quero três. O preço está muito alto!','quero três. o preço está muito alto!','Três, por favor. O preço é muito caro.','três, por favor. o preço é muito caro.'],
    'Três = three. Preço = price. Alto / caro = high / expensive.'],

  ['pt-067','Ask for a medium shirt and say the large one is too big.',
    ['Tem no tamanho médio? O grande está muito grande.','tem no tamanho médio? o grande está muito grande.','Quero no tamanho médio. O grande é muito grande.','quero no tamanho médio. o grande é muito grande.'],
    'Tamanho médio = medium size. Grande = large / big.'],

  ['pt-068','Say you\'re looking for a beautiful, unique gift for a friend.',
    ['Procuro um presente bonito e único para meu amigo.','procuro um presente bonito e único para meu amigo.','Estou procurando um presente bonito e único.','estou procurando um presente bonito e único.'],
    'Procuro = I\'m looking for. Bonito = beautiful. Único = unique.'],

  ['pt-069','Tell the assistant you\'re looking for a shirt and ask if you can see it.',
    ['Procuro uma camisa. Posso ver?','procuro uma camisa. posso ver?','Estou procurando uma camisa. Posso ver esta?','estou procurando uma camisa. posso ver esta?'],
    'Procuro = I\'m looking for. Posso ver = can I see.'],

  ['pt-070','Ask for a shirt in medium, check the price, and ask if you can see it.',
    ['Tem no tamanho médio? Quanto custa? Posso ver?','tem no tamanho médio? quanto custa? posso ver?','Tem no tamanho médio? Posso ver? Quanto custa?','tem no tamanho médio? posso ver? quanto custa?'],
    'Tamanho médio = medium size. Quanto custa = how much. Posso ver = can I see.'],

  ['pt-071','Greet a shop owner, say you\'re looking for a gift, and ask how much it costs.',
    ['Bom dia! Procuro um presente. Quanto custa?','bom dia! procuro um presente. quanto custa?','Bom dia! Estou procurando um presente. Quanto custa?','bom dia! estou procurando um presente. quanto custa?'],
    'Bom dia = good morning. Procuro = I\'m looking for. Quanto custa = how much.'],

  ['pt-072','Ask if the product is fresh and where the market is.',
    ['Este produto é fresco? Onde fica a feira?','este produto é fresco? onde fica a feira?','É fresco? Onde é a feira?','é fresco? onde é a feira?'],
    'Fresco = fresh. Onde fica = where is. Feira = market.'],

  ['pt-073','Say this bag is better than that one and the prices are the same.',
    ['Esta bolsa é melhor que aquela e os preços são iguais.','esta bolsa é melhor que aquela e os preços são iguais.','Esta é melhor. Os preços são iguais.','esta é melhor. os preços são iguais.'],
    'Melhor = better. Iguais = the same / equal.'],

  ['pt-074','Ask for a blue shirt in medium.',
    ['Tem uma camisa azul no tamanho médio?','tem uma camisa azul no tamanho médio?','Tem esta camisa em azul, no tamanho médio?','tem esta camisa em azul, no tamanho médio?'],
    'Azul = blue. Camisa = shirt. Tamanho médio = medium size.'],

  ['pt-075','Ask for a discount and a receipt.',
    ['Tem desconto? Posso ter um recibo?','tem desconto? posso ter um recibo?','Tem desconto? Preciso de um recibo.','tem desconto? preciso de um recibo.'],
    'Desconto = discount. Recibo = receipt.'],

  ['pt-076','Say the item is damaged and you want to return it.',
    ['Este item está estragado. Eu quero devolver.','este item está estragado. eu quero devolver.','Está estragado. Posso devolver?','está estragado. posso devolver?'],
    'Estragado = damaged. Devolver = to return.'],

  ['pt-077','Ask if they can lower the price and say you accept the final offer.',
    ['Pode baixar o preço? Aceito o último preço.','pode baixar o preço? aceito o último preço.','Pode baixar? Aceito!','pode baixar? aceito!'],
    'Pode baixar = can you lower. Aceito = I accept. Último preço = final price.'],

  ['pt-078','Ask if the market is near and confirm you turn right to get there.',
    ['A feira está perto? Viro à direita?','a feira está perto? viro à direita?','É longe? Viro à direita para chegar?','é longe? viro à direita para chegar?'],
    'Perto = near. Viro à direita = I turn right.'],

  ['pt-079','Say you chose this item, you want to buy it, and you\'ll pay by card.',
    ['Escolhi este. Quero comprar e vou pagar com cartão.','escolhi este. quero comprar e vou pagar com cartão.','Eu escolhi este. Vou comprar e pagar com cartão.','eu escolhi este. vou comprar e pagar com cartão.'],
    'Escolhi = I chose. Comprar = to buy. Pagar com cartão = pay by card.'],

  ['pt-080','Summarize your Amsterdam shopping: you found a beautiful gift and paid with cash.',
    ['Encontrei um presente bonito e paguei com dinheiro.','encontrei um presente bonito e paguei com dinheiro.','Procurei um presente. Era muito bonito. Paguei com dinheiro.','procurei um presente. era muito bonito. paguei com dinheiro.'],
    'Encontrei = I found. Bonito = beautiful. Paguei = I paid. Dinheiro = cash.'],
]

// ─── Load levels.json ──────────────────────────────────────────────────────────

const levelsPath = r('src/data/pt/levels.json')
const levels = JSON.parse(readFileSync(levelsPath, 'utf8'))
const levelMap = Object.fromEntries(levels.map(l => [l.id, l]))

// ─── Process each phrase ───────────────────────────────────────────────────────

for (const [levelId, prompt, acceptedAnswers, hint] of PHRASES) {
  const level = levelMap[levelId]
  if (!level) { console.error(`✗ level ${levelId} not found`); continue }

  const num = String(level.order).padStart(3, '0')
  const exPath = r(`src/data/pt/exercises/level-${num}.json`)

  // Read existing exercises
  const exercises = JSON.parse(readFileSync(exPath, 'utf8'))
  const nextOrder = exercises.length + 1
  const newId = `${levelId}-ex-${String(nextOrder).padStart(3, '0')}`

  // Append new phrase exercise
  exercises.push({
    id: newId,
    type: 'typing',
    levelId,
    order: nextOrder,
    points: 15,
    prompt,
    acceptedAnswers,
    hint,
  })

  writeFileSync(exPath, JSON.stringify(exercises, null, 2))

  // Update level's exerciseIds
  level.exerciseIds.push(newId)

  console.log(`✓ ${levelId} → ${newId}`)
}

// ─── Save updated levels.json ──────────────────────────────────────────────────

writeFileSync(levelsPath, JSON.stringify(levels, null, 2))
console.log(`\n✓ levels.json updated — all 80 levels now have a phrase exercise.`)
