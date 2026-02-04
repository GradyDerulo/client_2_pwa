const sharp = require("sharp");

const sizes = [48, 72, 96, 144, 192, 512];

sizes.forEach(size => {
  sharp("public/logo.png")
    .resize(size, size)
    .toFile(`public/icon-${size}.png`)
    .then(() => console.log(`✅ icon-${size}.png généré`))
    .catch(err => console.error(err));
});
