$url = 'https://cdn.jsdelivr.net/npm/@studio-freight/lenis@1.0.42/dist/lenis.min.js'
$out = 'D:\PROJECTS [GITHUB]\REPDUELS\assets\vendor\lenis.min.js'
Invoke-WebRequest -Uri $url -OutFile $out
Write-Host "Downloaded lenis.min.js"