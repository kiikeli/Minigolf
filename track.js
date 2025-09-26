const trackData = (function() {
    let data = '';
    for (let y = 0; y < 33; y++) {
        for (let x = 0; x < 65; x++) {
            if (x === 10 && y === 5) {data += 901000}
            else if (x === 11 && y === 4) {data += 901000}
            
            // Super trampo
            else if (x === 31 && y === 14) {data += "B02000"}
            else if (x === 32 && y === 14) {data += "B01000"}
            else if (x === 33 && y === 14) {data += "B01000"}
            else if (x === 33 && y === 15) {data += "B01000"}
            else if (x === 33 && y === 16) {data += "B01000"}
            else if (x === 33 && y === 17) {data += "B01000"}
            else if (x === 33 && y === 18) {data += "B01000"}
            else if (x === 33 && y === 19) {data += "901000"}

            

            //else if (x === 11 && y === 5) {data += 9000}
            else if (x === 4 && y === 10) {data += 902000}
            
            // Seinä neliö
            else if (x === 15 && y === 15) {data += 901000}
            
            // Seinä kolmio
            else if (x === 19 && y === 19) {data += 902000}
            else if (x === 24 && y === 24) {data += "B02000"}
            

            // 1 pikselin viisto
            else if (x === 35 && y === 25) {data += 908000}
            else if (x === 36 && y === 24) {data += 908000}
            else if (x === 37 && y === 23) {data += 908000}
            else if (x === 34 && y === 25) {data += 909000}

            // Reunat
            else if (x === 0 || x === 64 || y === 0 || y === 32) {
                data += '901000'; // Seinä (foreground=9)
            } else if (x === 2 && y === 2) {
                data += '000100'; // Aloitus (special=1)
            } else if (x === 60 && y === 29) {
                data += '000200'; // Reikä (special=2)
            } else {
                data += '000000'; // Ruoho (background=0)
            }
        }
    }
    return data;
})();

// Ruoho = 0
// Vesi = 4
// Seinä = 9
// Trampo = 7
