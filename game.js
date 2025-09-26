// Canvas ja konteksti
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;


// Äänet


function playWallHitSound() {
  const bounceSound = new Audio('Sounds/Collision 1.mp3');
    bounceSound.volume = 0.8;
  bounceSound.play();
}

const NoteSound0 = new Audio('Sounds/Note0.mp3');
const NoteSound1 = new Audio('Sounds/Note1.mp3');
const NoteSound2 = new Audio('Sounds/Note2.mp3');
const NoteSound3 = new Audio('Sounds/Note3.mp3');
const NoteSound4 = new Audio('Sounds/Note4.mp3');
const NoteSound5 = new Audio('Sounds/Note5.mp3');
const NoteSound6 = new Audio('Sounds/Note6.mp3');
const NoteSound7 = new Audio('Sounds/Note7.mp3');
const NoteSound8 = new Audio('Sounds/Note8.mp3');
const NoteSound9 = new Audio('Sounds/Note9.mp3');
const NoteSound10 = new Audio('Sounds/Note10.mp3');
const NoteSound11 = new Audio('Sounds/Note11.mp3');

// Tilemapin mitat ja tileyksiköt
const TILE_SIZE = 21;
const MAP_WIDTH = 65;
const MAP_HEIGHT = 33;
const TOTAL_TILES = MAP_WIDTH * MAP_HEIGHT;
const ASCII_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const TILES_PER_ROW = 8;
const TILES_PER_COLUMN = 8;
const TILE_SPACING = 1;

// ASCII-merkkien muunnos numeerisiksi ID-arvoiksi
const tileValueLookup = {};
for (let i = 0; i < ASCII_CHARS.length; i++) {
    tileValueLookup[ASCII_CHARS[i]] = i;
}

// Globaali välimuisti muotojen pikselidatalle
let shapePixelData = []; // Poistettu manuaalinen shapePixelData[1] alustus, tehdään parseShapePixelData:ssa

// Tile-taulukot
let tileArray = [];
let shapeArray = [];
let specialArray = [];
let tileCache = {};

let underElement;
let underElementFG;
let underElementBG;
let collisionElement
let backgroundElement
let foregroundElement


// Aiming
const maxDistance = 120;

// Ball
let friction = 1;
const maxSpeed = 21;




// Lisää nämä olemassa olevien globaalien muuttujien joukkoon
let collisionCount = 0; // Törmäysten määrä per lyönti
let lastShotPosition = null; // Edellinen lyöntipaikka {x, y, tileX, tileY, vx, vy}
//let trackData = null; // Tallenna nykyinen rata resetointia varten


// Lataa kuvat
const tilesetImage = new Image();
const shapesImage = new Image();
const specialImage = new Image();
const ballImage = new Image();
let imagesLoaded = 0;

tilesetImage.src = 'Images/Tileset.png';
shapesImage.src = 'Images/Shapes.png';
specialImage.src = 'Images/Special.png';
ballImage.src = 'Images/balls.png';

// Aseta canvasin koko
canvas.width = MAP_WIDTH * TILE_SIZE; // 1024 px
canvas.height = MAP_HEIGHT * TILE_SIZE; // 512 px
console.log(`Canvas alustettu: ${canvas.width}x${canvas.height}`);

function checkImagesLoaded() {
    imagesLoaded++;
    console.log(`Kuva ladattu, ladattuja kuvia: ${imagesLoaded}/4`);
    if (imagesLoaded === 4) {
        console.log('Kaikki kuvat ladattu, leikataan tilet...');
        cutTiles().then(() => {
            console.log('Tilet leikattu, ladataan rata...');
            loadTrack();
        }).catch((e) => {
            console.error('Virhe tilejen leikkaamisessa:', e);
        });
    }
}

tilesetImage.onload = checkImagesLoaded;
shapesImage.onload = checkImagesLoaded;
specialImage.onload = checkImagesLoaded;
ballImage.onload = checkImagesLoaded;
tilesetImage.onerror = () => console.error('Virhe ladattaessa Tileset.png');
shapesImage.onerror = () => console.error('Virhe ladattaessa Shapes.png');
specialImage.onerror = () => console.error('Virhe ladattaessa Special.png');
ballImage.onerror = () => console.error('Virhe ladattaessa balls.png');

// Tilemapin data
let tileMap = [];

// Pallon tiedot
let ball = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 9.5,
    tileX: 0,
    tileY: 0,
    tile: null,
    bounceCount: 0
};

// Right, Bottom, Left, Top, ne, se, sw, nw
const ballFrameDirections = {
  right: [],
  bottom: [],
  left: [],
  top: [],
  ne: [],
  se: [],
  sw: [],
  nw: []
};
/*
-9 -8 -7 -6 -5 -4 -3 -2 -1  0  1  2  3  4  5  6  7  8  9
[0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0], -9
[0, 0, 0, 0, 0, 2, 2, 2, 0, 0, 0, 2, 2, 2, 0, 0, 0, 0, 0], -8
[0, 0, 0, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 0, 0, 0], -7
[0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 0, 0], -6
[0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0], -5
[0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 0], -4
[0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0], -3
[1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1], -2
[1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], -1
[1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],  0
[1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],  1
[1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1],  2
[0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0],  3
[0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 0],  4
[0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0],  5
[0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 0, 0],  6
[0, 0, 0, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 0, 0, 0],  7
[0, 0, 0, 0, 0, 2, 2, 2, 0, 0, 0, 2, 2, 2, 0, 0, 0, 0, 0],  8
[0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0]   9
*/

/*
const ballFrameCoordinates = {
  top: [[7,0], [8,0], [9,0], [10,0], [11,0]],
  bottom: [[7,18], [8,18], [9,18], [10,18], [11,18]],
  left: [[0,7], [0,8], [0,9], [0,10], [0,11]],
  right: [[18,7], [18,8], [18,9], [18,10], [18,11]],
  ne: [[11,1], [12,1], [13,1], [13,2], [14,2], [15,2], [16,3], [16,4], [17,5]],
  se: [[12,16], [13,16], [14,15], [15,15], [16,13], [17,13], [16,14], [12,17], [17,11]],
  sw: [[1,11], [1,12], [1,13], [2,13], [2,14], [3,15], [4,15], [5,16], [6,16]],
  nw: [[5,1], [6,1], [7,1], [3,2], [4,2], [5,2], [2,3], [3,3], [2,4]]
};
*/



const ballFrameCoordinates = {
  top: [[-2,-9], [-1,-9], [0,-9], [1,-9], [2,-9]], //
  bottom: [[-2,9], [-1,9], [0,9], [1,9], [2,9]], //
  left: [[-9,-2], [-9,-1], [-9,0], [-9,1], [-9,2]], //
  right: [[9,-2], [9,-1], [9,0], [9,1], [9,2]], //
  ne: [[2,-8], [3,-8], [4,-8], [4,-7], [5,-7], [6,-7], [6,-6], [7,-6], [7,-5], [7,-4], [8,-4], [8,-3], [8,-2]], //
  se: [[2,8], [3,8], [4,8], [4,7], [5,7], [6,7], [6,6], [7,6], [7,5], [7,4], [8,4], [8,3], [8,2]], //
  sw: [[-2,8], [-3,8], [-4,8], [-4,7], [-5,7], [-6,7], [-6,6], [-7,6], [-7,5], [-7,4], [-8,4], [-8,3], [-8,2]], //
  nw: [[-2,-8], [-3,-8], [-4,-8], [-4,-7], [-5,-7], [-6,-7], [-6,-6], [-7,-6], [-7,-5], [-7,-4], [-8,-4], [-8,-3], [-8,-2]], //
};

/*
const ballFrameCoordinates = {
  top: [[-2,-9], [-1,-9], [0,-9], [1,-9], [2,-9]], //
  bottom: [[-2,9], [-1,9], [0,9], [1,9], [2,9]], //
  left: [[-9,-2], [-9,-1], [-9,0], [-9,1], [-9,2]], //
  right: [[9,-2], [9,-1], [9,0], [9,1], [9,2]], //
  ne: [[2,-8], [3,-8], [4,-8], [4,-7], [5,-7], [6,-7], [6,-6], [7,-6], [7,-5], [7,-4], [8,-4], [8,-3], [8,-2]], //
  se: [[2,8], [3,8], [4,8], [4,7], [5,7], [6,7], [6,6], [7,6], [7,5], [7,4], [8,4], [8,3], [8,2]], //
  sw: [[-2,8], [-3,8], [-4,8], [-4,7], [-5,7], [-6,7], [-6,6], [-7,6], [-7,5], [-7,4], [-8,4], [-8,3], [-8,2]], //
  nw: [[-2,-8], [-3,-8], [-4,-8], [-4,-7], [-5,-7], [-6,-7], [-6,-6], [-7,-6], [-7,-5], [-7,-4], [-8,-4], [-8,-3], [-8,-2]], //
};
*/

// Tähtäyksen tila
let isAiming = false;
let aimX = 0;
let aimY = 0;

// Peli-loopin hallinta
let animationFrameId = null;


let startPositionX;
let startPositionY;

// Alusta pallon sijainti aloitustileltä (special=1)
function initializeBall() {
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            if (tileMap[y][x].special === 1) {
                ball.tileX = x;
                ball.tileY = y;
                startPositionX = x * TILE_SIZE + TILE_SIZE / 2;
                startPositionY = y * TILE_SIZE + TILE_SIZE / 2;
                ball.x = startPositionX;
                ball.y = startPositionY;
                ball.vx = 0;
                ball.vy = 0;
                console.log(`Pallo alustettu kohtaan: (${ball.tileX}, ${ball.tileY})`);
                return;
            }
        }
    }
    console.warn('Aloitustileä (special=1) ei löydy, pallo asetetaan keskelle');
    ball.x = canvas.width / 2;
    ball.y = canvas.height / 2;
    ball.tileX = Math.floor(ball.x / TILE_SIZE);
    ball.tileY = Math.floor(ball.y / TILE_SIZE);
    ball.vx = 0;
    ball.vy = 0;
    ball.bounceCount = 0;
}

// Leikkaa tilet kuvista
async function cutTiles() {
    const tileWidth = TILE_SIZE;
    const tileHeight = TILE_SIZE;

    // Alusta taulukot
    for (let y = 0; y < TILES_PER_COLUMN; y++) {
        tileArray[y] = [];
        shapeArray[y] = [];
        specialArray[y] = [];
        for (let x = 0; x < TILES_PER_ROW; x++) {
            tileArray[y][x] = null;
            shapeArray[y][x] = null;
            specialArray[y][x] = null;
        }
    }

    // Tarkista kuvien lataus
    if (!tilesetImage.complete || tilesetImage.naturalWidth === 0) {
        console.error('Tileset.png ei ole ladattu oikein');
        return;
    }
    if (!shapesImage.complete || shapesImage.naturalWidth === 0) {
        console.error('Shapes.png ei ole ladattu oikein');
        return;
    }
    if (!specialImage.complete || specialImage.naturalWidth === 0) {
        console.error('Special.png ei ole ladattu oikein');
        return;
    }
    if (!ballImage.complete || ballImage.naturalWidth === 0) {
        console.error('balls.png ei ole ladattu oikein');
        return;
    }

    await cutTileSet(tilesetImage, tileArray, tileWidth, tileHeight, 'Tileset');
    await cutTileSet(shapesImage, shapeArray, tileWidth, tileHeight, 'Shapes');
    await cutTileSet(specialImage, specialArray, tileWidth, tileHeight, 'Special');
    ball.tile = await cutBallTile();
    await parseShapePixelData(); // Kutsu päivitettyä funktiota

    // Tarkista leikatut tilet
    for (let y = 0; y < TILES_PER_COLUMN; y++) {
        for (let x = 0; x < TILES_PER_ROW; x++) {
            if (tileArray[y][x] && (!tileArray[y][x].complete || tileArray[y][x].naturalWidth === 0)) {
                console.warn(`Tile (${x}, ${y}) ei ole täysin ladattu (Tileset)`);
            }
            if (shapeArray[y][x] && (!shapeArray[y][x].complete || shapeArray[y][x].naturalWidth === 0)) {
                console.warn(`Muoto-tile (${x}, ${y}) ei ole täysin ladattu (Shapes)`);
            }
            if (specialArray[y][x] && (!specialArray[y][x].complete || specialArray[y][x].naturalWidth === 0)) {
                console.warn(`Erikoistile (${x}, ${y}) ei ole täysin ladattu (Special)`);
            }
        }
    }
}

async function cutTileSet(image, array, tileWidth, tileHeight, name) {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = tileWidth;
    tempCanvas.height = tileHeight;
    const tempCtx = tempCanvas.getContext('2d');

    const promises = [];
    for (let y = 0; y < TILES_PER_COLUMN; y++) {
        for (let x = 0; x < TILES_PER_ROW; x++) {
            const startX = 1 + x * (tileWidth + TILE_SPACING);
            const startY = 1 + y * (tileHeight + TILE_SPACING);
            tempCtx.clearRect(0, 0, tileWidth, tileHeight);
            try {
                tempCtx.drawImage(image, startX, startY, tileWidth, tileHeight, 0, 0, tileWidth, tileHeight);
                const tileData = tempCtx.getImageData(0, 0, tileWidth, tileHeight);

                // Muuta vaaleansininen (RGB 112, 146, 190) läpinäkyväksi
                if (name === 'Shapes' || name === 'Special') {
                    for (let i = 0; i < tileData.data.length; i += 4) {
                        const r = tileData.data[i];
                        const g = tileData.data[i + 1];
                        const b = tileData.data[i + 2];
                        if (r === 112 && g === 146 && b === 190) {
                            tileData.data[i + 3] = 0;
                        }
                    }
                    tempCtx.putImageData(tileData, 0, 0);
                }

                const tileImage = new Image();
                promises.push(
                    new Promise((resolve, reject) => {
                        tileImage.onload = () => {
                            array[y][x] = tileImage;
                            console.log(`Leikattu tile ${name}: (${x}, ${y}) koordinaateista (${startX}, ${startY})`);
                            resolve();
                        };
                        tileImage.onerror = () => {
                            console.error(`Virhe ladattaessa tileä ${name} koordinaateista (${startX}, ${startY})`);
                            reject();
                        };
                        tileImage.src = tempCanvas.toDataURL();
                    })
                );
            } catch (e) {
                console.error(`Virhe leikatessa tileä ${name} koordinaateista (${startX}, ${startY}): ${e.message}`);
            }
        }
    }
    await Promise.all(promises);
}

async function cutBallTile() {
    const ballWidth = 19; //19
    const ballHeight = 19; //19
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = ballWidth;
    tempCanvas.height = ballHeight;
    const tempCtx = tempCanvas.getContext('2d');

    const startX = 1;
    const startY = 1;
    tempCtx.drawImage(ballImage, startX, startY, ballWidth, ballHeight, 0, 0, ballWidth, ballHeight);
    const ballData = tempCtx.getImageData(0, 0, ballWidth, ballHeight);

    // Muuta vaaleansininen (RGB 112, 146, 190) läpinäkyväksi
    for (let i = 0; i < ballData.data.length; i += 4) {
        const r = ballData.data[i];
        const g = ballData.data[i + 1];
        const b = ballData.data[i + 2];
        if (r === 112 && g === 146 && b === 190) {
            ballData.data[i + 3] = 0;
        }
    }

    tempCtx.putImageData(ballData, 0, 0);
    const ballTile = new Image();
    return new Promise((resolve, reject) => {
        ballTile.onload = () => {
            console.log('Pallon tile leikattu onnistuneesti läpinäkyvällä taustalla (0,0)');
            resolve(ballTile);
        };
        ballTile.onerror = () => {
            console.error('Virhe ladattaessa pallon tileä (0,0)');
            reject();
        };
        ballTile.src = tempCanvas.toDataURL();
    });
}

function getTileByID(tileId) {
    if (tileId >= 0 && tileId < 64) {
        const x = tileId % 8;
        const y = Math.floor(tileId / 8);
        if (tileArray[y][x]) {
            return tileArray[y][x];
        }
        console.warn(`Tileä ID:llä ${tileId} ei löydy (tileArray[${y}][${x}])`);
    }
    return null;
}

function getShapeByID(shapeId) {
    if (shapeId >= 0 && shapeId < 64) {
        const x = shapeId % 8;
        const y = Math.floor(shapeId / 8);
        if (shapeArray[y][x]) {
            if (!shapeArray[y][x].complete || shapeArray[y][x].naturalWidth === 0) {
                console.warn(`Muoto-tile ID:llä ${shapeId} ei ole täysin ladattu`);
            }
            return shapeArray[y][x];
        }
        console.warn(`Muotoa ID:llä ${shapeId} ei löydy (shapeArray[${y}][${x}])`);
    }
    return null;
}

function getSpecialByID(specialId) {
    if (specialId >= 0 && specialId < 64) {
        const x = specialId % 8;
        const y = Math.floor(specialId / 8);
        if (specialArray[y][x]) {
            if (!specialArray[y][x].complete || specialArray[y][x].naturalWidth === 0) {
                console.warn(`Erikoistile ID:llä ${specialId} ei ole täysin ladattu`);
            }
            return specialArray[y][x];
        }
        console.warn(`Erikoiselementtiä ID:llä ${specialId} ei löydy (specialArray[${y}][${x}])`);
    }
    return null;
}

async function modifyTileWithShape(foregroundId, shapeId) {
    console.log(`Muokataan tileä: fg=${foregroundId}, shape=${shapeId}`);
    const cacheKey = `${foregroundId}-${shapeId}`;
    if (tileCache[cacheKey]) {
        console.log(`Käytetään välimuistia tilelle: fg=${foregroundId}, shape=${shapeId}`);
        return tileCache[cacheKey];
    }

    const foreground = getTileByID(foregroundId);
    const shape = getShapeByID(shapeId);
    if (!foreground || !shape) {
        console.warn(`Ei voitu muokata tileä: fg=${foregroundId}, shape=${shapeId} (foreground=${!!foreground}, shape=${!!shape})`);
        return foreground;
    }

    if (!foreground.complete || foreground.naturalWidth === 0) {
        console.warn(`Etuala-tile fg=${foregroundId} ei ole täysin ladattu`);
        return null;
    }
    if (!shape.complete || shape.naturalWidth === 0) {
        console.warn(`Muoto-tile shape=${shapeId} ei ole täysin ladattu`);
        return null;
    }

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = TILE_SIZE;
    tempCanvas.height = TILE_SIZE;
    const tempCtx = tempCanvas.getContext('2d');

    try {
        tempCtx.drawImage(foreground, 0, 0);
        const fgData = tempCtx.getImageData(0, 0, TILE_SIZE, TILE_SIZE);
        tempCtx.clearRect(0, 0, TILE_SIZE, TILE_SIZE);
        tempCtx.drawImage(shape, 0, 0);
        const shapeData = tempCtx.getImageData(0, 0, TILE_SIZE, TILE_SIZE);

        // Käytä shapeData:n läpinäkyvyyttä maskina
        for (let i = 0; i < shapeData.data.length; i += 4) {
            if (shapeData.data[i + 3] === 0) {
                fgData.data[i + 3] = 0;
            }
        }

        tempCtx.putImageData(fgData, 0, 0);
        const result = new Image();
        return new Promise((resolve, reject) => {
            result.onload = () => {
                console.log(`Tile muokattu onnistuneesti: fg=${foregroundId}, shape=${shapeId}`);
                tileCache[cacheKey] = result;
                resolve(result);
            };
            result.onerror = () => {
                console.error(`Virhe ladattaessa muokattua tileä: fg=${foregroundId}, shape=${shapeId}`);
                reject();
            };
            result.src = tempCanvas.toDataURL();
        });
    } catch (e) {
        console.error(`Virhe muokatessa tileä fg=${foregroundId}, shape=${shapeId}: ${e.message}`);
        return null;
    }
}

async function modifyTileWithSpecial(specialId) {
    console.log(`Muokataan erikoiselementtiä: special=${specialId}`);
    const cacheKey = `special-${specialId}`;
    if (tileCache[cacheKey]) {
        console.log(`Käytetään välimuistia erikoiselementille: special=${specialId}`);
        return tileCache[cacheKey];
    }

    const special = getSpecialByID(specialId);
    if (!special) {
        console.warn(`Ei voitu muokata erikoiselementtiä: special=${specialId}`);
        return null;
    }

    if (!special.complete || special.naturalWidth === 0) {
        console.warn(`Erikoiselementti special=${specialId} ei ole täysin ladattu`);
        return null;
    }

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = TILE_SIZE;
    tempCanvas.height = TILE_SIZE;
    const tempCtx = tempCanvas.getContext('2d');

    try {
        tempCtx.drawImage(special, 0, 0);
        const specialData = tempCtx.getImageData(0, 0, TILE_SIZE, TILE_SIZE);

        // Vaaleansininen on jo käsitelty cutTileSetissä, joten vain piirretään
        tempCtx.putImageData(specialData, 0, 0);
        const result = new Image();
        return new Promise((resolve, reject) => {
            result.onload = () => {
                console.log(`Erikoiselementti muokattu onnistuneesti: special=${specialId}`);
                tileCache[cacheKey] = result;
                resolve(result);
            };
            result.onerror = () => {
                console.error(`Virhe ladattaessa muokattua erikoiselementtiä: special=${specialId}`);
                reject();
            };
            result.src = tempCanvas.toDataURL();
        });
    } catch (e) {
        console.error(`Virhe muokatessa erikoiselementtiä special=${specialId}: ${e.message}`);
        return null;
    }
}

// Funktio muodon pikselidatan lukemiseen 16x16 taulukoksi
async function parseShapePixelData() {
    try {
        // Varmista, että shapesImage on ladattu
        if (!shapesImage.complete || shapesImage.naturalWidth === 0 || shapesImage.naturalHeight === 0) {
            throw new Error('Shapes.png ei ole ladattu oikein');
        }

        console.log(`Shapes.png ladattu: ${shapesImage.naturalWidth}x${shapesImage.naturalHeight}`);

        const tileSize = TILE_SIZE;
        const tilesPerRow = 8;
        const tileSpacing = 1;

        // Validoidaan kuvan mitat
        const expectedWidth = tilesPerRow * (tileSize + tileSpacing) - tileSpacing;
        const expectedHeight = Math.ceil(64 / tilesPerRow) * (tileSize + tileSpacing) - tileSpacing;
        if (shapesImage.naturalWidth < expectedWidth || shapesImage.naturalHeight < expectedHeight) {
            console.error(`Shapes.png mitat eivät täsmää: odotettu ${expectedWidth}x${expectedHeight}, saatu ${shapesImage.naturalWidth}x${shapesImage.naturalHeight}`);
            throw new Error('Kuvan mitat eivät vastaa odotettua muotojen ruudukkoa');
        }

        const canvas = document.createElement('canvas');
        canvas.width = tileSize;
        canvas.height = tileSize;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        shapePixelData = [];

        for (let shapeId = 0; shapeId < 64; shapeId++) {
            shapePixelData[shapeId] = [];
            const x = shapeId % tilesPerRow;
            const y = Math.floor(shapeId / tilesPerRow);
            const shapeTile = shapeArray[y][x];

            if (!shapeTile || !shapeTile.complete || shapeTile.naturalWidth === 0) {
                console.warn(`Muoto-tile shapeId=${shapeId} ei ole ladattu (shapeArray[${y}][${x}])`);
                // Täytä tyhjällä datalla, jos tile puuttuu
                for (let py = 0; py < tileSize; py++) {
                    shapePixelData[shapeId][py] = Array(tileSize).fill(0);
                }
                continue;
            }

            ctx.clearRect(0, 0, tileSize, tileSize);
            ctx.drawImage(shapeTile, 0, 0, tileSize, tileSize);
            const tileData = ctx.getImageData(0, 0, tileSize, tileSize);

            for (let py = 0; py < tileSize; py++) {
                shapePixelData[shapeId][py] = [];
                for (let px = 0; px < tileSize; px++) {
                    const i = (py * tileSize + px) * 4;
                    shapePixelData[shapeId][py][px] = tileData.data[i + 3] > 0 ? 1 : 0;
                }
            }

            // Lokeista kiinteiden pikseleiden määrä vain shapeId 0, 1, 2
            if (shapeId <= 2) {
                const solidPixelCount = shapePixelData[shapeId].flat().reduce((sum, val) => sum + val, 0);
                console.log(`Muoto ${shapeId}: ${solidPixelCount} kiinteää pikseliä`);
                console.log(`Muoto ${shapeId} pikselidata:`);
                console.log(shapePixelData[shapeId].map(row => row.join('')).join('\n'));
            }
        }

        console.log('shapePixelData alustettu onnistuneesti');
    } catch (error) {
        console.error('parseShapePixelData epäonnistui:', error);
        throw error;
    }
}


/*
    // Varmista shape=1 oikean alakulman kolmioksi (/)
    shapePixelData[0] = [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
    ];

    shapePixelData[1] = [
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1],
        [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
    ];
    shapePixelData[2] = [
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
    ];
    console.log('shapePixelData[1] alustettu:', shapePixelData[1]);
    */


function parseTrack(trackString) {
    // Päivitetään odotettu pituus vastaamaan 6 merkkiä per tile
    if (trackString.length !== TOTAL_TILES * 6) {
        console.error('Virheellinen radan pituus:', trackString.length, 'odotettu:', TOTAL_TILES * 6);
        return false;
    }

    tileMap = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
        tileMap[y] = [];
        for (let x = 0; x < MAP_WIDTH; x++) {
            const index = (y * MAP_WIDTH + x) * 6; // Jokainen tile käyttää nyt 6 merkkiä
            const tileData = trackString.slice(index, index + 4); // Luetaan vain ensimmäiset 4 merkkiä
            if (!tileData.split('').every(c => tileValueLookup.hasOwnProperty(c))) {
                console.error('Virheellinen merkki tile-datassa:', tileData, 'kohdassa:', x, y);
                return false;
            }
            const fg = tileValueLookup[tileData[0]];
            const bg = tileValueLookup[tileData[1]];
            const shape = tileValueLookup[tileData[2]];
            const special = tileValueLookup[tileData[3]];
            tileMap[y][x] = { fg, bg, shape, special };
            if (fg === 2 || fg === 5 || fg === 9 || fg == 22 || bg === 0 || special === 1 || special === 2 || shape > 0) {
                console.log(`Tile kohdassa (${x}, ${y}): fg=${fg}, bg=${bg}, shape=${shape}, special=${special}`);
            }
        }
    }
    console.log('Rata parsittu onnistuneesti');
    return true;
}

async function preloadTiles() {
    console.log('Esivalmistellaan tilet...');
    tileCache = {};
    const promises = [];

    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            const tile = tileMap[y][x];
            if (tile.shape > 0) {
                const cacheKey = `${tile.fg}-${tile.shape}`;
                if (!tileCache[cacheKey]) {
                    promises.push(modifyTileWithShape(tile.fg, tile.shape));
                }
            }
            if (tile.special > 0) {
                const cacheKey = `special-${tile.special}`;
                if (!tileCache[cacheKey]) {
                    promises.push(modifyTileWithSpecial(tile.special));
                }
            }
        }
    }

    try {
        await Promise.all(promises);
        console.log('Tilet esivalmisteltu onnistuneesti');
    } catch (e) {
        console.error('Virhe tilejen esivalmistelussa:', e.message);
    }
}

function renderTileMap() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    try {
        for (let y = 0; y < MAP_HEIGHT; y++) {
            for (let x = 0; x < MAP_WIDTH; x++) {
                const tile = tileMap[y][x];
                const drawX = x * TILE_SIZE;
                const drawY = y * TILE_SIZE;

                // Piirrä tausta (bg)
                if (tile.bg >= 0 && tile.bg < 64) {
                    const bgTile = getTileByID(tile.bg);
                    if (bgTile && bgTile.complete && bgTile.naturalWidth > 0) {
                        ctx.drawImage(bgTile, drawX, drawY, TILE_SIZE, TILE_SIZE);
                    } else {
                        ctx.fillStyle = 'gray';
                        ctx.fillRect(drawX, drawY, TILE_SIZE, TILE_SIZE);
                        console.warn(`Taustatileä ID:llä ${tile.bg} ei löydy tai ei ole ladattu kohdassa (${x}, ${y})`);
                    }
                }

                // Piirrä etuala (fg)
                if (tile.fg >= 0 && tile.fg < 64) {
                    if (tile.shape > 0) {
                        const cacheKey = `${tile.fg}-${tile.shape}`;
                        const modifiedFg = tileCache[cacheKey];
                        if (modifiedFg && modifiedFg.complete && modifiedFg.naturalWidth > 0) {
                            ctx.drawImage(modifiedFg, drawX, drawY, TILE_SIZE, TILE_SIZE);
                        } else {
                            const fgTile = getTileByID(tile.fg);
                            if (fgTile && fgTile.complete && fgTile.naturalWidth > 0) {
                                ctx.drawImage(fgTile, drawX, drawY, TILE_SIZE, TILE_SIZE);
                                console.warn(`Muokattua tileä fg=${tile.fg}, shape=${tile.shape} ei löydy, käytetään perus-tileä kohdassa (${x}, ${y})`);
                            } else {
                                ctx.fillStyle = 'gray';
                                ctx.fillRect(drawX, drawY, TILE_SIZE, TILE_SIZE);
                                console.warn(`Etualatileä ID:llä ${tile.fg} ei löydy tai ei ole ladattu kohdassa (${x}, ${y})`);
                            }
                        }
                    } else {
                        const fgTile = getTileByID(tile.fg);
                        if (fgTile && fgTile.complete && fgTile.naturalWidth > 0) {
                            ctx.drawImage(fgTile, drawX, drawY, TILE_SIZE, TILE_SIZE);
                        } else {
                            ctx.fillStyle = 'gray';
                            ctx.fillRect(drawX, drawY, TILE_SIZE, TILE_SIZE);
                            console.warn(`Etualatileä ID:llä ${tile.fg} ei löydy tai ei ole ladattu kohdassa (${x}, ${y})`);
                        }
                    }
                }

                // Piirrä erikoiselementti (special)
                if (tile.special > 0 && tile.special < 64) {
                    const cacheKey = `special-${tile.special}`;
                    const specialTile = tileCache[cacheKey];
                    if (specialTile && specialTile.complete && specialTile.naturalWidth > 0) {
                        ctx.drawImage(specialTile, drawX, drawY, TILE_SIZE, TILE_SIZE);
                    } else {
                        ctx.fillStyle = 'gray';
                        ctx.fillRect(drawX, drawY, TILE_SIZE, TILE_SIZE);
                        console.warn(`Erikoistileä ID:llä ${tile.special} ei löydy tai ei ole ladattu kohdassa (${x}, ${y})`);
                    }
                }
            }
        }

        // Näytä törmäyslaskuri oikeassa alakulmassa
        ctx.fillStyle = 'white';
        ctx.font = '16px Arial';
        ctx.textAlign = 'right';
        //ctx.fillText(`Törmäykset: ${collisionCount}`, canvas.width - 60, canvas.height - 60);
    } catch (e) {
        console.error('Virhe tilemapin renderöinnissä:', e.message);
    }
}

function stopGameLoop() {
    if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
        console.log('Pelisilmukka pysäytetty');
    }
}

function loadTrack(trackString = trackData) {
    console.log('Ladataan rata...');
    stopGameLoop(); // Pysäytä pelisilmukka ennen uuden radan lataamista
    tileCache = {}; // Tyhjennä välimuisti
    if (parseTrack(trackString)) {
        preloadTiles().then(() => {
            initializeBall();
            collisionCount = 0; // Nollaa törmäyslaskuri
            lastShotPosition = null; // Nollaa edellinen lyöntipaikka
            gameLoop();
        }).catch((e) => {
            console.error('Virhe tilejen esivalmistelussa:', e.message);
            alert('Radan lataaminen epäonnistui tilejen käsittelyssä!');
        });
    } else {
        alert('Radan lataaminen epäonnistui! Tarkista merkkijono.');
    }
    // Lisää tämä tarkistaaksesi shapeId-arvot
    let shapeCounts = {};
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            const shapeId = tileMap[y][x].shape;
            shapeCounts[shapeId] = (shapeCounts[shapeId] || 0) + 1;
        }
    }
    console.log('tileMap shapeId-arvojen jakautuma:', shapeCounts);
}

document.getElementById('loadButton').addEventListener('click', () => {
    const trackString = document.getElementById('trackInput').value;
    console.log('Ladataan rata tekstikentästä');
    loadTrack(trackString);

    bounceSound.load(); // Valmistelee äänen toistoa varten
    NoteSound0.load();
    NoteSound1.load();
    NoteSound2.load();
    NoteSound3.load();
    NoteSound4.load();
    NoteSound5.load();
    NoteSound6.load();
    NoteSound7.load();
    NoteSound8.load();
    NoteSound9.load();
    NoteSound10.load();
    NoteSound11.load();
    // Jos sinulla on jo olemassa funktio radan lataamiseen, voit kutsua sitä tässä

});

// Tähtäyksen ja kursorin käsittely
canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    aimX = event.clientX - rect.left;
    aimY = event.clientY - rect.top;
    if (ball.vx === 0 && ball.vy === 0) {
        isAiming = true; // Näytä tähtäysviiva, kun pallo on pysähtynyt
    }
});

canvas.addEventListener('mousedown', (event) => {
    if (ball.vx !== 0 || ball.vy !== 0) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;

    const dx = clickX - ball.x;
    const dy = clickY - ball.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    
    
    // Epälineaarinen skaalaus: distance^2
    const speed = Math.min((distance * distance) / (maxDistance * maxDistance), 1) * maxSpeed;

    if (distance > 0) {
        lastShotPosition = {
            x: ball.x,
            y: ball.y,
            tileX: ball.tileX,
            tileY: ball.tileY,
            vx: 0,
            vy: 0
        };
        collisionCount = 0;
        ball.vx = (dx / distance) * speed;
        ball.vy = (dy / distance) * speed;
        console.log(`Lyönti: etäisyys=${distance.toFixed(2)}, nopeus=${speed.toFixed(2)}, vx=${ball.vx.toFixed(2)}, vy=${ball.vy.toFixed(2)}`);
        isAiming = false;
    }
});

// "s"-näppäimen käsittely pallon siirtämiseksi kursorin kohdalle
document.addEventListener('keydown', (event) => {
    if (event.key === 's') {
        ball.vx = 0;
        ball.vy = 0;
        ball.x = aimX;
        ball.y = aimY;
        ball.tileX = Math.floor(ball.x / TILE_SIZE);
        ball.tileY = Math.floor(ball.y / TILE_SIZE);
        isAiming = true; // Näytä tähtäysviiva siirtymisen jälkeen
        console.log(`Pallo pysäytetty ja siirretty kursorin kohdalle: x=${ball.x.toFixed(2)}, y=${ball.y.toFixed(2)}`);
    } else if (event.key === 'L' || event.key === 'l') {
        if (lastShotPosition) {
            ball.x = lastShotPosition.x;
            ball.y = lastShotPosition.y;
            ball.tileX = lastShotPosition.tileX;
            ball.tileY = lastShotPosition.tileY;
            ball.vx = lastShotPosition.vx;
            ball.vy = lastShotPosition.vy;
            collisionCount = 0; // Nollaa törmäyslaskuri
            isAiming = true;
            console.log(`Pallo palautettu edelliseen lyöntipaikkaan: x=${ball.x.toFixed(2)}, y=${ball.y.toFixed(2)}`);
        } else {
            console.log('Ei edellistä lyöntipaikkaa');
        }
    } else if (event.key === 'R' || event.key === 'r') {
        if (trackData) {
            console.log('Resetoidaan rata');
            loadTrack(trackData);
        } else {
            console.log('Ei rataa resetointiin');
        }
    }
    if (event.key === 'd') {
        toggleDebugMode();
    }
});

let debugMode = false; // Globaali muuttuja

function toggleDebugMode() {
    debugMode = !debugMode;
}
let currentFrame = 0;
function gameLoop() {
    currentFrame++;
    updateBall();
    renderTileMap();
    renderBall();
    //renderDebugShapes();
    if (debugMode) {
        renderDebugShapes();
    }
    if (isAiming) {
        renderAimLine();
    }
    animationFrameId = requestAnimationFrame(gameLoop);
}

//poistettu if (speed < 0.10) { kohdasta: //return { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, collided: false };

function updateBall() {
    
    // Laske pallon nopeus
    let speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);

    // Pysäytä pallo, kun nopeus alittaa tietyn rajan
    if (speed < 0.11) {
        ball.vx = 0;
        ball.vy = 0;
        ball.bounceCount = 0;
        isAiming = true;
        return;
    }

    // Lisää kitkaa, kun nopeus on matala
    if (speed < 0.87) {
        friction *= 0.996;
    }

    // Päivitä nopeudet kitkalla
    ball.vx *= friction;
    ball.vy *= friction;
    speed *= friction; // Päivitä speed kitkan vaikutuksen perusteella

    // Maksiminopeusrajoitus
    if (speed > maxSpeed) {
        const scale = maxSpeed / speed;
        ball.vx *= scale;
        ball.vy *= scale;
        speed = maxSpeed; // Päivitä speed maksiminopeusrajoituksen perusteella
    }

    // Laske askelkohtainen nopeus
    const maxStepSize = Math.min(ball.radius / 10, speed); // 5 ei, Toimii jopa 6, ehkä hyvä: 12 liikaa: 63
    const steps = Math.max(1, Math.ceil(speed / maxStepSize));
    const stepX = ball.vx / steps;
    const stepY = ball.vy / steps;

    for (let i = 0; i < steps; i++) {
        ball.x += stepX;
        ball.y += stepY;

        // Tarkista pallon alla oleva elementti
        underElement = checkUnderElement(ball.x, ball.y);
        if (underElement === 0) { // Ruoho
            friction = 0.99;
        }
        else if (underElement === 1) { // Hiekka
            friction = 0.887;
        }
        else if (underElement === 2) { // Muta
            friction = 0.815;
        }
        else if (underElement === 3) { // Jää
            friction = 0.995;
        }
        else if (underElement === 4) { // Vesi
            ball.vx = 0;
            ball.vy = 0;
            ball.x = lastShotPosition.x;
            ball.y = lastShotPosition.y;
        }
        else if (underElement === 5) { // Happo
            ball.vx = 0;
            ball.vy = 0;
            ball.x = startPositionX;
            ball.y = startPositionY;
        }
        // Tarkista törmäykset
        const collision = checkWallCollision(ball);
        if (collision.collided) {
            ball.x = collision.x;
            ball.y = collision.y;
            if (collisionElement === 9) { // Seinä
                ball.vx *= wallFriction;
                ball.vy *= wallFriction;

                playWallHitSound();

                /*
                bounceSound.play().catch(error => {
                 console.error("Äänen toistaminen epäonnistui:", error);
                });
                */
            }
            else if (collisionElement >= 40) {
                playNotes(collisionElement);
            }
            else {
            ball.vx = collision.vx;
            ball.vy = collision.vy;
            }

            ball.bounceCount = collision.bounceCount;
            collisionCount++;
            break; // Lopeta askellus törmäyksen jälkeen
        }
    }
}

/*
function playNotes(noteId) {
    if (noteId === 40)
        NoteSound0.play();
    else if (noteId === 41)
        NoteSound1.play();
    else if (noteId === 42)
        NoteSound2.play();
    else if (noteId === 43)
        NoteSound3.play();
    else if (noteId === 44)
        NoteSound4.play();
    else if (noteId === 45)
        NoteSound5.play();
    else if (noteId === 46)
        NoteSound6.play();
    else if (noteId === 47)
        NoteSound7.play();
    else if (noteId === 48)
        NoteSound8.play();
    else if (noteId === 49)
        NoteSound9.play();
    else if (noteId === 50)
        NoteSound10.play();
    else if (noteId === 51)
        NoteSound11.play();
}
*/
function playNotes(noteId) {
    const noteSounds = {
        40: 'Sounds/Note0.mp3',
        41: 'Sounds/Note1.mp3',
        42: 'Sounds/Note2.mp3',
        43: 'Sounds/Note3.mp3',
        44: 'Sounds/Note4.mp3',
        45: 'Sounds/Note5.mp3',
        46: 'Sounds/Note6.mp3',
        47: 'Sounds/Note7.mp3',
        48: 'Sounds/Note8.mp3',
        49: 'Sounds/Note9.mp3',
        50: 'Sounds/Note10.mp3',
        51: 'Sounds/Note11.mp3'
    };

    if (noteSounds[noteId]) {
        const sound = new Audio(noteSounds[noteId]);
        sound.play();
    }
}


function checkUnderElement(x, y) {
    const tx = Math.floor(x / TILE_SIZE);
	const ty = Math.floor(y / TILE_SIZE);
	const px = Math.floor(x % TILE_SIZE);
    const py = Math.floor(y % TILE_SIZE);

    const shapeNumber = tileMap[ty][tx].shape;
    underElementFG = tileMap[ty][tx].fg;
    underElementBG = tileMap[ty][tx].bg;

    if (shapePixelData[shapeNumber][py][px] === 1) { // Tarkistaa onko pikseli muotoa vai tyhjää
        return underElementFG;
    }
    else {
        return underElementBG;
    }
}

// Trampoliini
const trampolineMaxValue = 30;
const trampolineBoostValue = 1.15;
const angleTweak = -0.25; // Kulman säätö
const maxFullBounces = 5; // Maksimi kimmotukset täydellä teholla
const fadeBounces = 2; // Kimmotukset, joiden aikana tehostus vaimenee 0:aan

// Seinä
const wallFriction = 0.87; // 0.87 oli 0.83


function checkWallCollision(ball) {
    // Alustetaan bounceCount, jos se ei ole numero
    if (isNaN(ball.bounceCount) || ball.bounceCount === undefined) {
        ball.bounceCount = 0;
    }

    // Lasketaan dynaaminen boostValue
    let currentBoostValue = trampolineBoostValue;
    if (ball.bounceCount >= maxFullBounces) {
        if (ball.bounceCount < maxFullBounces + fadeBounces) {
            currentBoostValue = trampolineBoostValue * (maxFullBounces + fadeBounces - ball.bounceCount) / fadeBounces;
        } else {
            currentBoostValue = 0.0; // Ei tehostusta kimmotuksen 10 jälkeen
        }
    }

    // Oikea: vx > 0
    if (ball.vx > 0) {
        for (const pixel of ballFrameCoordinates.right) {
            if (pixelCollision(ball.x + pixel[0], ball.y + pixel[1])) {
                if (collisionElement === 9 || collisionElement >= 40) { // Seinä ------- NUOTTI
                    ball.vx = -ball.vx;
                } else if (collisionElement === 11) { // Trampo?
                    let speed = Math.abs(ball.vx);
                    let boost = Math.min(speed * (currentBoostValue + 1), trampolineMaxValue);
                    ball.vx = -boost;
                    ball.vx += ball.vy * angleTweak;
                    ball.vx = Math.sign(ball.vx) * Math.min(Math.abs(ball.vx), trampolineMaxValue);
                    ball.bounceCount++;
                }
                return { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, bounceCount: ball.bounceCount, collided: true };
            }
        }
    }
    // Vasen: vx < 0
    if (ball.vx < 0) {
        for (const pixel of ballFrameCoordinates.left) {
            if (pixelCollision(ball.x + pixel[0], ball.y + pixel[1])) {
                if (collisionElement === 9 || collisionElement >= 40) { //------- NUOTTI
                    ball.vx = -ball.vx;
                } else if (collisionElement === 11) {
                    let speed = Math.abs(ball.vx);
                    let boost = Math.min(speed * (currentBoostValue + 1), trampolineMaxValue);
                    ball.vx = boost;
                    ball.vx += ball.vy * angleTweak;
                    ball.vx = Math.sign(ball.vx) * Math.min(Math.abs(ball.vx), trampolineMaxValue);
                    ball.bounceCount++;
                }
                return { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, bounceCount: ball.bounceCount, collided: true };
            }
        }
    }
    // Alas: vy > 0
    if (ball.vy > 0) {
        for (const pixel of ballFrameCoordinates.bottom) {
            if (pixelCollision(ball.x + pixel[0], ball.y + pixel[1])) {
                if (collisionElement === 9 || collisionElement >= 40) { //------- NUOTTI
                    ball.vy = -ball.vy;
                } else if (collisionElement === 11) {
                    let speed = Math.abs(ball.vy);
                    let boost = Math.min(speed * (currentBoostValue + 1), trampolineMaxValue);
                    ball.vy = -boost;
                    ball.vy += ball.vx * angleTweak;
                    ball.vy = Math.sign(ball.vy) * Math.min(Math.abs(ball.vy), trampolineMaxValue);
                    ball.bounceCount++;
                }
                return { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, bounceCount: ball.bounceCount, collided: true };
            }
        }
    }
    // Ylös: vy < 0
    if (ball.vy < 0) {
        for (const pixel of ballFrameCoordinates.top) {
            if (pixelCollision(ball.x + pixel[0], ball.y + pixel[1])) {
                if (collisionElement === 9 || collisionElement >= 40) { //------- NUOTTI
                    ball.vy = -ball.vy;
                } else if (collisionElement === 11) {
                    let speed = Math.abs(ball.vy);
                    let boost = Math.min(speed * (currentBoostValue + 1), trampolineMaxValue);
                    ball.vy = boost;
                    ball.vy += ball.vx * angleTweak;
                    ball.vy = Math.sign(ball.vy) * Math.min(Math.abs(ball.vy), trampolineMaxValue);
                    ball.bounceCount++;
                }
                return { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, bounceCount: ball.bounceCount, collided: true };
            }
        }
    }
    
    // Kaakko: vx > 0, vy > 0
    if (
        (Math.abs(ball.vy) > Math.abs(ball.vx) && ball.vy > 0) ||
        (Math.abs(ball.vx) > Math.abs(ball.vy) && ball.vx > 0)
    ) {
        for (const pixel of ballFrameCoordinates.se) {
            if (pixelCollision(ball.x + pixel[0], ball.y + pixel[1])) {
                if (collisionElement === 9 || collisionElement >= 40) { //------- NUOTTI
                    let temp = ball.vx;
                    ball.vx = -ball.vy;
                    ball.vy = -temp;
                    //ball.x -= 0.526;
                    //ball.y -= 0.526;
                } else if (collisionElement === 11) {
                    let speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
                    let boost = Math.min(speed * (currentBoostValue + 1), trampolineMaxValue);
                    let tempVx = ball.vx;
                    ball.vx = -ball.vy * (boost / (speed || 1));
                    ball.vy = -tempVx * (boost / (speed || 1));
                    let tweak = ball.vy * angleTweak;
                    ball.vx += tweak;
                    ball.vx = Math.sign(ball.vx) * Math.min(Math.abs(ball.vx), trampolineMaxValue);
                    ball.vy = Math.sign(ball.vy) * Math.min(Math.abs(ball.vy), trampolineMaxValue);
                    ball.bounceCount++;
                }
                return { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, bounceCount: ball.bounceCount, collided: true };
            }
        }
    }

    // Koillinen: vx > 0, vy < 0
    if (
        (Math.abs(ball.vy) > Math.abs(ball.vx) && ball.vy < 0) ||
        (Math.abs(ball.vx) > Math.abs(ball.vy) && ball.vx > 0)
    ) {
        for (const pixel of ballFrameCoordinates.ne) {
            if (pixelCollision(ball.x + pixel[0], ball.y + pixel[1])) {
                if (collisionElement === 9 || collisionElement >= 40) { //------- NUOTTI
                    let temp = ball.vx;
                    ball.vx = ball.vy;
                    ball.vy = temp;
                } else if (collisionElement === 11) {
                    let speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
                    let boost = Math.min(speed * (currentBoostValue + 1), trampolineMaxValue);
                    let tempVx = ball.vx;
                    ball.vx = ball.vy * (boost / (speed || 1));
                    ball.vy = tempVx * (boost / (speed || 1));
                    let tweak = ball.vy * angleTweak;
                    ball.vx += tweak;
                    ball.vx = Math.sign(ball.vx) * Math.min(Math.abs(ball.vx), trampolineMaxValue);
                    ball.vy = Math.sign(ball.vy) * Math.min(Math.abs(ball.vy), trampolineMaxValue);
                    ball.bounceCount++;
                }
                return { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, bounceCount: ball.bounceCount, collided: true };
            }
        }
    }

    // Lounas: vx < 0, vy > 0
    if (
        (Math.abs(ball.vy) > Math.abs(ball.vx) && ball.vy > 0) ||
        (Math.abs(ball.vx) > Math.abs(ball.vy) && ball.vx < 0)
    ) {
        for (const pixel of ballFrameCoordinates.sw) {
            if (pixelCollision(ball.x + pixel[0], ball.y + pixel[1])) {
                if (collisionElement === 9 || collisionElement >= 40) { //------- NUOTTI
                    let temp = ball.vx;
                    ball.vx = ball.vy;
                    ball.vy = temp;
                } else if (collisionElement === 11) {
                    let speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
                    let boost = Math.min(speed * (currentBoostValue + 1), trampolineMaxValue);
                    let tempVx = ball.vx;
                    ball.vx = ball.vy * (boost / (speed || 1));
                    ball.vy = tempVx * (boost / (speed || 1));
                    let tweak = ball.vy * angleTweak;
                    ball.vx += tweak;
                    ball.vx = Math.sign(ball.vx) * Math.min(Math.abs(ball.vx), trampolineMaxValue);
                    ball.vy = Math.sign(ball.vy) * Math.min(Math.abs(ball.vy), trampolineMaxValue);
                    ball.bounceCount++;
                }
                return { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, bounceCount: ball.bounceCount, collided: true };
            }
        }
    }

    // Luode: vx < 0, vy < 0
    if (
        (Math.abs(ball.vy) > Math.abs(ball.vx) && ball.vy < 0) ||
        (Math.abs(ball.vx) > Math.abs(ball.vy) && ball.vx < 0)
    ) {
        for (const pixel of ballFrameCoordinates.nw) {
            
            if (pixelCollision(ball.x + pixel[0], ball.y + pixel[1])) {
                if (collisionElement === 9 || collisionElement >= 40) { //------- NUOTTI
                    let temp = ball.vx;
                    ball.vx = -ball.vy;
                    ball.vy = -temp;
                } else if (collisionElement === 11) {
                    let speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
                    let boost = Math.min(speed * (currentBoostValue + 1), trampolineMaxValue);
                    let tempVx = ball.vx;
                    ball.vx = -ball.vy * (boost / (speed || 1));
                    ball.vy = -tempVx * (boost / (speed || 1));
                    let tweak = ball.vy * angleTweak;
                    ball.vx += tweak;
                    ball.vx = Math.sign(ball.vx) * Math.min(Math.abs(ball.vx), trampolineMaxValue);
                    ball.vy = Math.sign(ball.vy) * Math.min(Math.abs(ball.vy), trampolineMaxValue);
                    ball.bounceCount++;
                }
                return { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, bounceCount: ball.bounceCount, collided: true };
            }
        }
    }

    // Ei törmäystä
    return { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, bounceCount: ball.bounceCount, collided: false };
}

function pixelCollision(x, y) {
	const tx = Math.floor(x / TILE_SIZE);
	const ty = Math.floor(y / TILE_SIZE);
	const px = Math.floor(x % TILE_SIZE);
    const py = Math.floor(y % TILE_SIZE);
    //const px = parseInt(x % TILE_SIZE);
    //const py = parseInt(y % TILE_SIZE);

    if (tx < 0 || tx >= MAP_WIDTH || ty < 0 || ty >= MAP_HEIGHT) {
        return false; // Pikseli on kartan ulkopuolella
    }
    
	const shapeNumber = tileMap[ty][tx].shape;
    collisionElement = tileMap[ty][tx].fg;

    // Tarkista onko elementti seinää
	if (collisionElement == 11 || collisionElement == 9 || collisionElement >= 40) {

        if (shapeNumber === 0 || shapeNumber === 1) { // Ehkä pitäisi laittaa tähän "If 0 tai 1"
            return true;
        }
        else if (shapePixelData[shapeNumber][py][px] === 1) {
            return true;
        }
        else {
            return false;
        }

        //console.log("Törmäys:", { vx: ball.vx, vy: ball.vy, x: ball.x, y: ball.y });
    }
}


// Säilytetään renderDebugShapes ennallaan, koska se on oikein
function renderDebugShapes() {
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            if (tileMap[y][x].fg === 9 && tileMap[y][x].shape >= 0) {
                const shapeId = tileMap[y][x].shape;
                const pixels = shapePixelData[shapeId] || [];
                if (!pixels.length) {
                    console.warn(`Ei pikselidataa muodolle ${shapeId} kohdassa (${x}, ${y})`);
                    continue;
                }
                const shapeOffsetX = x * TILE_SIZE;
                const shapeOffsetY = y * TILE_SIZE;

                for (let py = 0; py < TILE_SIZE; py++) {
                    for (let px = 0; px < TILE_SIZE; px++) {
                        if (pixels[py][px] === 1) {
                            ctx.fillStyle = shapeId === 0 ? 'red' : shapeId === 1 ? 'blue' : shapeId === 2 ? 'green' : 'purple';
                            ctx.fillRect(shapeOffsetX + px, shapeOffsetY + py, 1, 1);

                            let normalX = 0;
                            let normalY = 0;
                            let neighborCount = 0;
                            for (let ndy = -1; ndy <= 1; ndy++) {
                                for (let ndx = -1; ndx <= 1; ndx++) {
                                    if (ndx === 0 && ndy === 0) continue;
                                    const nx = px + ndx;
                                    const ny = py + ndy;
                                    let isEmpty = false;
                                    if (nx >= 0 && nx < TILE_SIZE && ny >= 0 && ny < TILE_SIZE) {
                                        isEmpty = pixels[ny][nx] === 0;
                                    } else {
                                        const neighborTileX = x + (nx < 0 ? -1 : nx >= TILE_SIZE ? 1 : 0);
                                        const neighborTileY = y + (ny < 0 ? -1 : ny >= TILE_SIZE ? 1 : 0);
                                        if (neighborTileX >= 0 && neighborTileX < MAP_WIDTH && neighborTileY >= 0 && neighborTileY < MAP_HEIGHT) {
                                            const neighborShape = tileMap[neighborTileY][neighborTileX].fg === 9 ? tileMap[neighborTileY][neighborTileX].shape : -1;
                                            const neighborPixels = neighborShape >= 0 ? (shapePixelData[neighborShape] || []) : [];
                                            const neighborPx = nx < 0 ? nx + TILE_SIZE : nx >= TILE_SIZE ? nx - TILE_SIZE : nx;
                                            const neighborPy = ny < 0 ? ny + TILE_SIZE : ny >= TILE_SIZE ? ny - TILE_SIZE : ny;
                                            isEmpty = neighborShape >= 0 && neighborPx >= 0 && neighborPx < TILE_SIZE && neighborPy >= 0 && neighborPy < TILE_SIZE ? neighborPixels[neighborPy][neighborPx] === 0 : true;
                                        } else {
                                            isEmpty = true;
                                        }
                                    }
                                    if (isEmpty) {
                                        normalX += -ndx;
                                        normalY += -ndy;
                                        neighborCount++;
                                    }
                                }
                            }
                            if (neighborCount > 0) {
                                normalX /= neighborCount;
                                normalY /= neighborCount;
                                const magnitude = Math.sqrt(normalX * normalX + normalY * normalY);
                                if (magnitude > 0) {
                                    normalX /= magnitude;
                                    normalY /= magnitude;
                                    ctx.beginPath();
                                    ctx.moveTo(shapeOffsetX + px + 0.5, shapeOffsetY + py + 0.5);
                                    ctx.lineTo(shapeOffsetX + px + 0.5 + normalX * 5, shapeOffsetY + py + 0.5 + normalY * 5);
                                    ctx.strokeStyle = 'blue';
                                    ctx.lineWidth = 1;
                                    ctx.stroke();
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

function renderBall() {
    if (ball.tile && ball.tile.complete && ball.tile.naturalWidth > 0) {
        ctx.drawImage(ball.tile, Math.round(ball.x - ball.radius), Math.round(ball.y - ball.radius), 19, 19);
        //ctx.drawImage(ball.tile, ball.x - ball.radius, ball.y - ball.radius, 19, 19); // 14 14 ???
    } else {
        ctx.fillStyle = 'red';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fill();
        console.warn('Pallon tileä ei voitu piirtää, käytetään varaväriä');
    }
}

function renderAimLine() {
    const dx = aimX - ball.x;
    const dy = aimY - ball.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const maxLength = 150;
    let endX, endY;

    if (distance > 0) {
        const scale = Math.min(maxLength, distance) / distance;
        endX = ball.x + dx * scale;
        endY = ball.y + dy * scale;
    } else {
        endX = ball.x + maxLength;
        endY = ball.y;
    }

    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(endX, endY);
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 0;
    ctx.stroke();
}