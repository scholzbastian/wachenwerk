set -e
cd /tmp/wwbuild
npx esbuild src/main.js --bundle --minify --format=iife --target=safari15 --legal-comments=inline --outfile=dist/bundle.js --log-level=warning
python3 -c "
b=open('dist/bundle.js').read().replace('</script','<\\\\/script')
h=open('src/shell.html').read().replace('/*BUNDLE*/',b)
open('dist/index.html','w').write(h); print('index.html', len(h)//1024, 'KB')"
cp src/sw.js dist/sw.js
