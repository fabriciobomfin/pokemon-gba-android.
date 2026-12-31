#define R32(a) (*(volatile unsigned*)(a))
#define R16(a) (*(volatile unsigned short*)(a))
#define R8(a) (*(volatile unsigned char*)(a))
__attribute__((section(".text.start"),naked)) void _start(void){asm("ldr sp,=0x02200000\n ldr r0,=main\n bx r0\n");}
#define SH ((volatile unsigned*)0x027FF000)
static void box(unsigned b,int x,int y,int w,int h,int c){volatile unsigned short*v=(void*)b;for(int j=0;j<h;j++)for(int i=0;i<w;i++)v[(y+j)*256+x+i]=c;}
int main(void){R32(0x4000304)=0x8003|0x200|0x20c;R8(0x4000240)=0x80;R32(0x4000000)=0x20000;
 R8(0x4000242)=0x84;R32(0x4001000)=0x10005|0x400;R16(0x400100C)=0x4084;R16(0x4001020)=256;R16(0x4001022)=0;R16(0x4001024)=0;R16(0x4001026)=256;
 box(0x6800000,0,0,256,192,0x9400|0x8000);box(0x6200000,0,0,256,192,0x8000|0x1CE7);int x=120,y=90;
 for(;;){while(R16(0x4000006)>=192);while(R16(0x4000006)<192);int k=~R16(0x4000130)&0x3ff;
 box(0x6800000,x,y,16,16,0x9400);if(k&16&&x<230)x++;if(k&32&&x>4)x--;if(k&64&&y>4)y--;if(k&128&&y<170)y++;box(0x6800000,x,y,16,16,(k&1)?0x801F:0xFFFF);
 if(SH[0]){int tx=SH[1]*256/4096,ty=SH[2]*192/4096;if(tx<250&&ty<186)box(0x6200000,tx,ty,6,6,0x83FF);}}}
