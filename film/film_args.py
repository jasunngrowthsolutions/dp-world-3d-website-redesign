import argparse,sys
p=argparse.ArgumentParser(); p.add_argument('shot'); p.add_argument('--frames',type=int,default=24); p.add_argument('--only',default='')
p.add_argument('--w',type=int,default=1280); p.add_argument('--h',type=int,default=720); p.add_argument('--samples',type=int,default=24); p.add_argument('--out',default='frames'); p.add_argument('--gpu',action='store_true'); p.add_argument('--tex',default='')
A=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:])
