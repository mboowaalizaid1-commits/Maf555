import numpy as np, sys
SR=48000; g=np.fromfile(sys.argv[1],np.float32).reshape(-1,2).astype(float); N=len(g); s=np.zeros(N); rng=np.random.default_rng(4)
def add(t,x,v=1.):
    i=int(t*SR); n=min(len(x),N-i); s[i:i+n]+=x[:n]*v
T=lambda d:np.arange(int(d*SR))/SR
def boom(d=1.1,f0=95,f1=38): t=T(d); f=f1+(f0-f1)*np.exp(-t*14); return np.tanh(2*np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*4.2))*np.minimum(1,t*900)
def lp(x,k):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X/(1+(f/k)**4),len(x))
def drone(d,f,rise=0.,grow=1.):
    t=T(d); k=t/d; o=0
    for m,dt in ((1,0),(1.004,1),(1.498,2),(2.01,3)): o=o+np.sin(2*np.pi*np.cumsum(f*m*(1+rise*k*k))/SR+dt)+.35*np.sin(4*np.pi*np.cumsum(f*m*(1+rise*k*k))/SR)
    return lp(o,1400)*(k**grow)*np.minimum(1,(d-t)*60)*.2
def tick(hi=1): t=T(.05); return lp(rng.standard_normal(len(t)),5200)*np.exp(-t*110)+.5*np.sin(2*np.pi*1900*hi*t)*np.exp(-t*140)
# the shadow
add(7.8,drone(3.1,41,0,.6),.55)
# the saw comes down
add(10.9,drone(2.05,55,.9,1.4),.8)
# the fast part, 120 bpm, a hit on every cut
for c in (17.1,18.1,19.1,20.2): add(c,boom(),.62)
for i in range(9): add(17.1+i*.5+.25,tick(1.2 if i%2 else 1),.32)
for i in range(6): add(20.45+i*.2,tick(1.4),.26)
add(17.1,drone(4.65,49,1.1,1.1),.75)
# the name
add(22.6,boom(1.8,120,33),.95)
m=np.stack([s,s],1)*.42+g*1.0
t=np.arange(N)/SR; env=np.interp(t,[0,7.6,7.8,12.7,12.8,14.4,14.55,17,17.08,21.7,21.76,23.7,24.3,27],[2.6,2.6,1.7,1.7,.85,.85,2.6,2.4,1.05,1.05,.8,.8,2.6,2.6]); m*=env[:,None]; m=np.tanh(m*1.1)
m*=np.minimum(1,(N/SR-np.arange(N)/SR)/.35)[:,None]
p=np.abs(m).max(); m/=max(p,1e-9)/.9; m.astype(np.float32).tofile(sys.argv[2])
