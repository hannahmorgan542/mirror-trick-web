const $ = s => document.querySelector(s)
$('#help').onclick = () => $('dialog').showModal()
if ($('canvas')) start()

function start(){
  const board = $('canvas'), ctx = board.getContext('2d'), studio = $('#studio')
  const today = new Date(), day = Math.floor(Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())/86400000)
  $('time').textContent = today.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})
  const scores = {}
  try {
    const saved = JSON.parse(localStorage.getItem('mirrorTrick'))
    if(saved?.day === day) Object.assign(scores,saved.scores)
  } catch {}
  // Each pair gives a turn column and the row to reach there.
  const routes = [
    [4,4+(day+1)%2,1,9+(day+1)%3,3],[1,5,4,10,2],[3,3,1,7,4,11,2],
    [4,3,2,6,0,10,4],[1,4,4,8,2,11,0],[2,5,4,10,1,7,3,12,5],
    [4,3,1,6,3,9,0,12,4],[1,8,4,4,2,11,5,6,3,12,1],
    [4,10,1,4,3,8,5,12,0,6,2]
  ]
  let level, mirrors, moves, startRow, endRow, solved, hint, selected, width, height, size
  const X = col => (col+1)*width/16, Y = row => (row+1)*height/7
  const message = 'Tap a mirror to rotate it and guide the beam into the golden target.'
  function load(n){
    level = n
    moves = 0
    solved = false
    selected = hint = -1
    const [row,...turns] = routes[n]
    startRow = endRow = row
    mirrors = []
    for(let i=0;i<turns.length;i+=2){
      const x = turns[i], y = turns[i+1]
      const incoming = Math.sign(x-(turns[i-2]??0)), outgoing = Math.sign((turns[i+2]??14)-x)
      const sign = Math.sign(y-endRow)
      mirrors.push({x,y:endRow,goal:sign*incoming},{x,y,goal:sign*outgoing})
      endRow = y
    }
    const offset = n ? (day-20819+n)%mirrors.length : 0
    mirrors.forEach((m,i)=>{
      const distance = (mirrors.length-1-i+offset+mirrors.length)%mirrors.length
      m.face = distance < 1+Math.floor(n/3) ? -m.goal : m.goal
    })
    $('#won').hidden = true
    $('#level').textContent = 'Level '+String(n+1).padStart(2,'0')+' / 09'
    $('#note').textContent = message
    document.querySelectorAll('.tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===Math.floor(n/3)))
    progress()
    if(width)draw()
  }
  function progress(){
    document.querySelectorAll('.card').forEach(b=>{
      const i = +b.dataset.go
      const count = Object.keys(scores).filter(k=>k>=i && k<i+3).length
      b.querySelector('em').textContent = $('.index') ? count+' of 3 solved' : scores[i] ? 'Best · '+scores[i]+' moves' : 'Unsolved'
    })
    if($('#total')) $('#total').textContent = Object.keys(scores).length+' / 9 solved'
  }
  function stroke(color,w,...points){
    ctx.strokeStyle=color
    ctx.lineWidth=w
    ctx.beginPath()
    for(const p of points) ctx.lineTo(...p)
    ctx.stroke()
  }
  function disc(x,y,r,color){
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.arc(x,y,r,0,2*Math.PI)
    ctx.fill()
  }
  function draw(){
    $('#moves').textContent = moves+' move'+(moves===1?'':'s')
    ctx.clearRect(0,0,width,height)
    ctx.lineCap=ctx.lineJoin='round'
    for(let a=0;a<15;a++) for(let b=0;b<6;b++) disc(X(a),Y(b),1.6,'#ffffff50')
    let x=0,y=startRow,dx=1,dy=0
    const path=[[X(x),Y(y)]]
    for(let steps=0;steps<200;steps++){
      x+=dx
      y+=dy
      if(x===14 && y===endRow || x<0 || x>14 || y<0 || y>5){
        path.push([X(x),Y(y)])
        break
      }
      const m=mirrors.find(m=>m.x===x && m.y===y)
      if(m){
        path.push([X(x),Y(y)])
        ;[dx,dy]=[dy*m.face,dx*m.face]
      }
    }
    const hit = x===14 && y===endRow
    ctx.shadowColor='#ff203b'
    ctx.shadowBlur=18*devicePixelRatio
    stroke('#ff224d88',10,...path)
    stroke('#ff3d49',5,...path)
    ctx.shadowBlur=0
    stroke('#fff2d6',2,...path)
    ctx.save()
    ctx.translate(X(0),Y(startRow))
    ctx.scale(size,size)
    for(const [a,b,w,h,c] of [[-22,-15,33,30,'#110e24'],[-20,-13,28,26,'#9291ac'],[-16,-10,33,20,'#361d37'],[-14,-8,29,16,'#fc463c'],[-14,-8,26,4,'#ff9585'],[13,-6,6,12,'#fff4d8']]){
      ctx.fillStyle=c
      ctx.fillRect(a,b,w,h)
    }
    stroke('#fff',3,[-5,-4],[0,0],[-5,4])
    ctx.restore()
    const tx=X(14),ty=Y(endRow)
    ctx.shadowColor='#ffb71c'
    ctx.shadowBlur=18*devicePixelRatio
    disc(tx,ty,21*size,'#ffb222')
    ctx.shadowBlur=0
    for(const [r,c] of [[18,'#fff5b0'],[15,'#512447'],[10,'#ee8115'],[7,'#ffdc46'],[4,'#fffac9']]) disc(tx,ty,r*size,c)
    mirrors.forEach(({x,y,face},i)=>{
      ctx.save()
      ctx.translate(X(x),Y(y))
      ctx.scale(size,size)
      if(i===hint || i===selected){
        ctx.strokeStyle=i===hint?'#ffda57':'white'
        ctx.lineWidth=3.6
        ctx.beginPath()
        ctx.arc(0,0,26,0,Math.PI*2)
        ctx.stroke()
      }
      ctx.rotate(face*Math.PI/4)
      ctx.lineCap='square'
      for(const [c,w,j] of [['#101328',14,1],['#7787ad',10,1],['#d5eaff',8,-1],['#7cd6ff',4,-1],['white',2,-4]]){
        stroke(c,w,[-16,j],[16,j])
      }
      stroke('#fff',2,[-7,1],[-3,-3])
      ctx.restore()
    })
    if(hit&&!solved){
      solved=true
      scores[level]=Math.min(scores[level]||Infinity,moves)
      try{localStorage.setItem('mirrorTrick',JSON.stringify({day,scores}))}catch{}
      progress()
      $('#won p').textContent = moves+' move'+(moves===1?'':'s')+' · Best '+scores[level]
      $('#won').hidden=false
      $('#note').textContent='Puzzle solved! '+$('#won p').textContent
      $('#next').focus({preventScroll:true})
    }
  }
  function resize(){
    width=board.clientWidth
    height=board.clientHeight
    board.width=width*devicePixelRatio
    board.height=height*devicePixelRatio
    ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)
    size=Math.min(1.25,width/480,height/260)
    draw()
  }
  function rotate(i){
    if(solved || i<0)return
    mirrors[i].face*=-1
    moves++
    hint=-1
    $('#note').textContent=message
    draw()
  }
  board.onclick=e=>{
    selected=-1
    const distances=mirrors.map(m=>Math.hypot(X(m.x)-e.offsetX,Y(m.y)-e.offsetY))
    const nearest=Math.min(...distances)
    if(nearest<Math.max(23,size*28))rotate(distances.indexOf(nearest))
  }
  board.onkeydown=e=>{
    if(e.key.startsWith('Arrow')){
      e.preventDefault()
      selected=(selected<0?0:selected+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+mirrors.length)%mirrors.length
      draw()
    }else if([' ','Enter'].includes(e.key)){
      e.preventDefault()
      rotate(Math.max(0,selected))
    }
  }
  $('#hint').onclick=()=>{
    if(solved)return
    hint=mirrors.findIndex(m=>m.face!==m.goal)
    selected=-1
    $('#note').textContent='Turn the mirror inside the gold circle.'
    draw()
  }
  $('#reset').onclick=()=>load(level)
  $('#next').onclick=()=>{load((level+1)%9);board.focus({preventScroll:true})}
  $('#full').onclick=async()=>{
    if(document.fullscreenElement)return document.exitFullscreen()
    if(studio.classList.contains('big'))return studio.classList.remove('big')
    try{await studio.requestFullscreen()}catch{studio.classList.add('big')}
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape')studio.classList.remove('big')})
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{
    load(+b.dataset.go)
    if(b.classList.contains('card'))studio.scrollIntoView({block:'start'})
  })
  load(0)
  new ResizeObserver(resize).observe(board)
  resize()
}
