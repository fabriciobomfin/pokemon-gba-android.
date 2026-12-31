#define R16(a) (*(volatile unsigned short*)(a))
__attribute__((section(".text.start"),naked)) void _start(void){asm("ldr sp,=0x03007f00\n ldr r0,=main\n bx r0\n");}
const char sv[] __attribute__((used,aligned(4)))="SRAM_V113";
#define V ((volatile unsigned short*)0x06000000)
#define S ((volatile unsigned char*)0x0E000000)
static void box(int x,int y,int w,int h,int c){for(int j=0;j<h;j++)for(int i=0;i<w;i++)V[(y+j)*240+x+i]=c;}
int main(void){*(volatile unsigned char*)0x02000100=0;volatile const char*p=sv;(void)*p;R16(0x4000204)=3;R16(0x4000000)=0x403;box(0,0,240,160,0x2A45);
 int x=100,y=70;unsigned f=0;int prev=0;int n=S[0];if(n==255)n=0;
 for(;;){while(R16(0x4000006)>=160);while(R16(0x4000006)<160);int k=~R16(0x4000130)&0x3ff;
  box(x,y,16,16,0x2A45);if(k&16&&x<220)x++;if(k&32&&x>4)x--;if(k&64&&y>24)y--;if(k&128&&y<140)y++;
  box(x,y,16,16,(k&1)?0x001F:(*(volatile unsigned char*)0x02000100)?0x7C00:0x7FFF);
  if((k&2)&&!(prev&2)){n++;S[0]=n;}prev=k;
  for(int i=0;i<16;i++)box(4+i*8,4,6,8,i<n?0x03FF:0x1084);
  box(140+(f%80),4,2,8,0x7C1F);box(139+(f%80)-(f%80?0:0),4,1,8,0x2A45);f++;}
}
