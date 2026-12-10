// Datas relativas a hoje, para os selos "Novo" e "Atualizado hoje" e para
// "Hoje em Volta Redonda" aparecerem rodando localmente sem o Supabase.
function hoursFromToday(hour, dayOffset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

const mockExtras = {
  "esquina-77": { createdAt: hoursFromToday(12, -6), updatedAt: hoursFromToday(9) },
  "boteco-do-porto": { createdAt: hoursFromToday(12, -90), updatedAt: hoursFromToday(15, -1) },
  "samba-da-rua": {
    createdAt: hoursFromToday(12, -120),
    updatedAt: hoursFromToday(10),
    vibes: ["musica-ao-vivo", "festa"],
    events: [
      { id: "roda-de-samba", title: "Roda de samba", description: "Samba de raiz com o grupo da casa", startsAt: hoursFromToday(21), endsAt: hoursFromToday(23, 0), price: 15 }
    ]
  },
  "quintal-boa-prosa": {
    createdAt: hoursFromToday(12, -60),
    vibes: ["musica-ao-vivo", "comer-bem"],
    events: [
      { id: "voz-e-violao", title: "Voz e violão com Lia", description: "MPB no quintal", startsAt: hoursFromToday(20), endsAt: hoursFromToday(22), price: null }
    ]
  },
  "varanda-aurora": { createdAt: hoursFromToday(12, -12), vibes: ["drinks", "date", "rooftop"] }
};

const baseMockBars = [
  {
    id: "esquina-77",
    name: "Esquina 77",
    neighborhood: "Vila Santa Cecília",
    city: "Volta Redonda",
    image:
      "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1200&q=80",
    distanceKm: 0.8,
    latitude: -22.51965,
    longitude: -44.10398,
    isOpen: true,
    priceLevel: "$$",
    promotion: "Chopp em dobro até 20h",
    address: "Rua 33, 77 - Vila Santa Cecília, Volta Redonda",
    hours: "Seg a qui: 17h-00h | Sex e sab: 17h-02h | Dom: 16h-23h",
    phone: "(24) 95555-0177",
    description:
      "Bar de esquina com mesas na calçada, chopp gelado e porções clássicas para dividir.",
    menu: {
      cervejas: [
        { name: "Chopp Pilsen 300ml", price: 9.9 },
        { name: "IPA long neck", price: 18.0 },
        { name: "Lager artesanal 600ml", price: 24.9 }
      ],
      drinks: [
        { name: "Caipirinha de limão", price: 18.0 },
        { name: "Gin tônica clássico", price: 26.0 },
        { name: "Moscow mule", price: 29.0 }
      ],
      porcoes: [
        { name: "Batata rústica", price: 28.0 },
        { name: "Isca de frango", price: 34.0 },
        { name: "Dadinho de tapioca", price: 31.0 }
      ],
      combos: [
        { name: "2 chopps + batata", price: 42.0 },
        { name: "Balde 6 long necks", price: 79.0 }
      ]
    }
  },
  {
    id: "boteco-do-porto",
    name: "Boteco do Porto",
    neighborhood: "Aterrado",
    city: "Volta Redonda",
    image:
      "https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&w=1200&q=80",
    distanceKm: 1.9,
    latitude: -22.51028,
    longitude: -44.09478,
    isOpen: true,
    priceLevel: "$",
    promotion: "Combo pastel + cerveja por R$ 29",
    address: "Rua 14, 420 - Aterrado, Volta Redonda",
    hours: "Ter a dom: 15h-01h",
    phone: "(24) 94444-2090",
    description:
      "Clima simples, preço amigo e cardápio direto ao ponto para happy hour sem complicação.",
    menu: {
      cervejas: [
        { name: "Pilsen lata", price: 7.5 },
        { name: "Garrafa 600ml", price: 14.0 },
        { name: "Chopp claro 300ml", price: 8.9 }
      ],
      drinks: [
        { name: "Caipiroska", price: 16.0 },
        { name: "Cuba libre", price: 17.0 },
        { name: "Aperol spritz", price: 24.0 }
      ],
      porcoes: [
        { name: "Pastel misto 6 unidades", price: 26.0 },
        { name: "Mandioca frita", price: 24.0 },
        { name: "Bolinho de carne", price: 29.0 }
      ],
      combos: [
        { name: "3 garrafas 600ml", price: 39.0 },
        { name: "Pastel + 2 latas", price: 29.0 }
      ]
    }
  },
  {
    id: "varanda-aurora",
    name: "Varanda Aurora",
    neighborhood: "Jardim Amália",
    city: "Volta Redonda",
    image:
      "https://images.unsplash.com/photo-1572116469696-31de0f17cc34?auto=format&fit=crop&w=1200&q=80",
    distanceKm: 1.1,
    latitude: -22.51692,
    longitude: -44.11322,
    isOpen: false,
    priceLevel: "$$$",
    promotion: "",
    address: "Rua Paulo de Frontin, 1200 - Jardim Amália, Volta Redonda",
    hours: "Qua a sab: 18h-02h | Dom: 12h-18h",
    phone: "(24) 98888-1200",
    description:
      "Varanda arejada, cozinha de bar autoral e carta de drinks para noites mais longas.",
    menu: {
      cervejas: [
        { name: "Pilsen artesanal 500ml", price: 22.0 },
        { name: "Witbier 500ml", price: 25.0 },
        { name: "Stout 355ml", price: 21.0 }
      ],
      drinks: [
        { name: "Negroni", price: 32.0 },
        { name: "Gin com frutas vermelhas", price: 34.0 },
        { name: "Margarita", price: 30.0 }
      ],
      porcoes: [
        { name: "Croquete de costela", price: 42.0 },
        { name: "Queijo coalho com melaço", price: 35.0 },
        { name: "Mini burgers", price: 48.0 }
      ],
      combos: [
        { name: "2 drinks + croquete", price: 92.0 },
        { name: "Degustação de cervejas", price: 65.0 }
      ]
    }
  },
  {
    id: "marola-bar",
    name: "Marola Bar",
    neighborhood: "Retiro",
    city: "Volta Redonda",
    image:
      "https://images.unsplash.com/photo-1538488881038-e252a119ace7?auto=format&fit=crop&w=1200&q=80",
    distanceKm: 3.0,
    latitude: -22.49782,
    longitude: -44.10635,
    isOpen: true,
    priceLevel: "$$",
    promotion: "Caipirinha de frutas com 25% off",
    address: "Av. Sávio Gama, 1888 - Retiro, Volta Redonda",
    hours: "Todos os dias: 16h-01h",
    phone: "(24) 97777-1888",
    description:
      "Bar descontraído perto da praia, com petiscos de frutos do mar e drinks tropicais.",
    menu: {
      cervejas: [
        { name: "Long neck premium", price: 13.0 },
        { name: "Chopp 400ml", price: 14.5 },
        { name: "Balde 4 long necks", price: 46.0 }
      ],
      drinks: [
        { name: "Caipirinha de cajá", price: 19.0 },
        { name: "Mojito", price: 24.0 },
        { name: "Piña colada", price: 27.0 }
      ],
      porcoes: [
        { name: "Isca de peixe", price: 39.0 },
        { name: "Camarão alho e óleo", price: 58.0 },
        { name: "Macaxeira frita", price: 25.0 }
      ],
      combos: [
        { name: "Balde + macaxeira", price: 64.0 },
        { name: "2 mojitos + isca", price: 79.0 }
      ]
    }
  },
  {
    id: "quintal-boa-prosa",
    name: "Quintal Boa Prosa",
    neighborhood: "Centro",
    city: "Volta Redonda",
    image:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80",
    distanceKm: 0.6,
    latitude: -22.52346,
    longitude: -44.10391,
    isOpen: false,
    priceLevel: "$$",
    promotion: "Música ao vivo sem couvert às quintas",
    address: "Rua Gustavo Lira, 310 - Centro, Volta Redonda",
    hours: "Qui a sab: 17h-02h | Dom: 13h-21h",
    phone: "(24) 96666-0310",
    description:
      "Quintal urbano com mesas coletivas, cervejas locais e porções bem servidas.",
    menu: {
      cervejas: [
        { name: "Lager local 473ml", price: 17.0 },
        { name: "Session IPA 473ml", price: 22.0 },
        { name: "Chopp escuro 300ml", price: 13.0 }
      ],
      drinks: [
        { name: "Rabo de galo", price: 20.0 },
        { name: "Gin tônica da casa", price: 28.0 },
        { name: "Spritz de maracujá", price: 26.0 }
      ],
      porcoes: [
        { name: "Linguiça artesanal", price: 36.0 },
        { name: "Polenta frita", price: 27.0 },
        { name: "Tábua de frios", price: 52.0 }
      ],
      combos: [
        { name: "2 lagers + polenta", price: 55.0 },
        { name: "Tábua + garrafa de vinho", price: 118.0 }
      ]
    }
  },
  {
    id: "samba-da-rua",
    name: "Samba da Rua",
    neighborhood: "Conforto",
    city: "Volta Redonda",
    image:
      "https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1200&q=80",
    distanceKm: 2.3,
    latitude: -22.52694,
    longitude: -44.08384,
    isOpen: true,
    priceLevel: "$$",
    promotion: "",
    address: "Rua Sessenta, 91 - Conforto, Volta Redonda",
    hours: "Qua a dom: 18h-03h",
    phone: "(24) 93333-0091",
    description:
      "Boteco musical com roda de samba, cerveja bem gelada e cozinha brasileira.",
    menu: {
      cervejas: [
        { name: "Garrafa 600ml", price: 17.0 },
        { name: "Chopp claro 300ml", price: 10.0 },
        { name: "Malzbier long neck", price: 12.0 }
      ],
      drinks: [
        { name: "Caipirinha tradicional", price: 20.0 },
        { name: "Batida de coco", price: 18.0 },
        { name: "Jorge Amado", price: 24.0 }
      ],
      porcoes: [
        { name: "Feijoada aperitivo", price: 44.0 },
        { name: "Bolinho de feijoada", price: 35.0 },
        { name: "Torresmo crocante", price: 33.0 }
      ],
      combos: [
        { name: "Feijoada + 2 chopps", price: 62.0 },
        { name: "4 caipirinhas", price: 70.0 }
      ]
    }
  }
];

export const mockBars = baseMockBars.map((bar) => ({ ...bar, ...(mockExtras[bar.id] ?? {}) }));
