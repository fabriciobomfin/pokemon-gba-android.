#define R16(a) (*(volatile unsigned short*)(a))
__attribute__((section(".text.start"),naked)) void _start(void){asm("ldr sp,=0x0380FF00\n ldr r0,=main\n bx r0\n");}
#define SH ((volatile unsigned*)0x027FF000)
static int sp(int v){while(R16(0x40001C0)&0x80);R16(0x40001C2)=v;while(R16(0x40001C0)&0x80);return R16(0x40001C2)&0xff;}
static int rd(int c){R16(0x40001C0)=0x8A01;sp(c);int a=sp(0);R16(0x40001C0)=0x8201;int b=sp(0);return ((a&0x7f)<<5)|(b>>3);}
int main(void){SH[0]=0;for(;;){while(R16(0x4000006)!=100);while(R16(0x4000006)==100);if(!(R16(0x4000136)&0x40)){SH[1]=rd(0xD0);SH[2]=rd(0x90);SH[0]=1;}else SH[0]=0;}}
