process.env.PAGES_BUILD = '1'
require('node:child_process').execSync('npm run build', {stdio:'inherit'})
