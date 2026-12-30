# wspolne ustawienia renderu (tower.py) i skladania (comp.py)
# kamera: (wysokosc, gora kadru, dol kadru) w metrach; 1 m = 100 px CSS, z=0 to y=637
C={'f5':(1.75,6.37,-.65),'f4':(-1.95,-.65,-3.49),'f3':(-4.75,-3.49,-6.29),'f2':(-7.55,-6.29,-9.09),'f1':(-10.35,-9.09,-11.89),'fB':(-14.2,-11.89,-15.59)}
TOP={'f5':0,'f4':702,'f3':986,'f2':1266,'f1':1546,'fB':1826,'ground':2196}; END=2406
# ludzie: (plik w p/, x, glebokosc, y podlogi)
PPL={'f4':[('accp',.27,.78,962),('bald',1.6,.75,962)],'f3':[('mug',-1.66,.7,1242),('bobr',-.36,.95,1239),('blu',.38,.95,1239),('wave',1.66,.7,1242)],'f2':[('tech',-1.64,.7,1522)],'f1':[('cook',-1.64,.7,1802)],'fB':[('care',-1.66,.6,2196)]}
SHADOWS=[('kip',-.97),('mor',.97),('chair',-.97),('mor',-.97),('kip',.97)]
