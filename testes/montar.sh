#!/bin/bash
# Compila as ROMs de teste (código próprio, sem conteúdo comercial).
set -e; cd "$(dirname "$0")"
c(){ arm-none-eabi-gcc -mcpu=$2 -marm -O1 -ffreestanding -nostdlib -T $1.ld $1.c -lgcc -o /tmp/$1.elf 2>/dev/null; arm-none-eabi-objcopy -O binary /tmp/$1.elf $3; }
c gba arm7tdmi g.bin; c n9 arm946e-s n9.bin; c n7 arm7tdmi n7.bin; python3 mk.py; rm -f g.bin n9.bin n7.bin; ls -la *.gba *.nds
