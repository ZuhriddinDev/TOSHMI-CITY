# The rear and side wings close the rectangle around a 48 x 28 m open court.
for side in (-1,1):
    solid('Render',30*side,10.94,-34,12,21.88,28)
    for face in (24,36):
        x=side*face
        for f in range(6):
            y=1.98+f*3.3
            solid('GlassBlue',x,y,-34,.125,1.91,26)
            solid('Aluminium',x,y+.48,-34,.17,.06,26)
            solid('Porcelain',x,y-1.03,-34,.36,.15,26.45)
            for j in range(21):solid('Aluminium',x,y,-47+j*1.3,.18,1.97,.066)
    for f in range(6):
        y=1.98+f*3.3
        for z in [-20,-48,-58]:
            length=20 if z!=-58 else 31
            x=side*(length/2+2.4)
            solid('GlassBlue',x,y,z,length,1.94,.12)
            solid('Aluminium',x,y+.51,z,length,.065,.17)
            solid('Porcelain',x,y-1.04,z,length+.24,.13,.45)
            count=round(length/1.31)
            for j in range(count+1):solid('Aluminium',side*(2.4+length*j/count),y,z,.07,2,.17)
    # Boundary railings and clipped lawn margins.
    for i in range(22):
        z=1.45+i*2.95
        solid('Graphite',side*39.5,.66,z,.09,1.32,.09)
    for y in [.32,.8,1.25]:
        solid('Graphite',39.5*side,y,32,.065,.065,64)
        solid('Graphite',25.5*side,y,64,28,.065,.065)
    for i in range(10):solid('Stone',side*(12+i*3),.69,64,.34,1.38,.34)
    for i in range(4):
        solid('Aluminium',side*7.8,.09+.165*i,5,.52-i*.078,.17,.52-i*.078,n=20)
    # Porcelain and slate inlay on the central walk.
    for x in (5.84,6.18,6.91):
        solid('Graphite' if x!=6.18 else 'Porcelain',side*x,.004,33,.098,.01,66)
    for i in range(1,33):
        solid('Navy',side*6.51,.008,2*i,.29,.012,.29,math.pi/4)
    for i in range(1,66):
        solid('Grout',side*3.45,.001,i,6.9,.006,.019)
solid('Render',0,10.94,-53,72,21.88,10)
for i in range(-5,6):solid('Grout',i*1.05,.001,33,.014,.005,66)
for rad,band in [(4.26,'Graphite'),(4.47,'Porcelain'),(4.7,'Graphite'),(5.22,'Porcelain')]:
    for i in range(84):
        a=math.tau*i/84
        solid(band,math.sin(a)*rad,.014,32+math.cos(a)*rad,math.tau*rad/84,.012,.105, a)
for i in range(32):
    a=math.tau*i/32
    solid('Navy',math.sin(a)*4.96,.012,32+math.cos(a)*4.96,.19,.013,.19,a+math.pi/4)
# Continuous white central panel and a pair of full-height blue curtain walls.
for s in (-1,1):
    for i in range(23):
        solid('GlassBlue',3*s,.48+i*.94,.55,2.77,.918,.12)
    for i in range(5):
        solid('Aluminium',s*(1.62+i*.69),10.9,.635,.028,21.8,.05)
    solid('Porcelain',s*4.63,10.98,.255,.22,21.93,.94)
    solid('Aluminium',s*33.72,11,.433,.036,20.84,.11)
    solid('Graphite',s*35.08,11,.36,.13,20.85,.18)
