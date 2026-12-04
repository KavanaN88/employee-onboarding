export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Existing tokens
        navy:    "#080E1B",
        panel:   "#0D1626",
        sidebar: "#0B1423",
        card:    "#111E30",
        border:  "#26384B",
        cy:      "#32DCEB",
        teal:    "#39CDBB",
        electric:"#438BFF",
        text:    "#F4F7FB",
        muted:   "#9BAABD",
        success: "#32D583",
        warning: "#F5B942",
        danger:  "#F06472",
        // NEXO tokens
        nexonavy:       "#0B1630",
        nexodeepnavy:   "#101D3A",
        nexoblue:       "#315BDB",
        nexopurple:     "#6854E8",
        nexolightblue:  "#EAF0FF",
        nexolightbg:    "#F7F8FC",
        nexomaintext:   "#172033",
        nexosecondary:  "#687386",
      },
    },
  },
};
