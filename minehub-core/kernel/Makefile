# MineHub Core Kernel Module Makefile

obj-m += minehub_core.o

KVERSION := $(shell uname -r)
KDIR := /lib/modules/$(KVERSION)/build
PWD := $(shell pwd)

all:
	$(MAKE) -C $(KDIR) M=$(PWD) modules

clean:
	$(MAKE) -C $(KDIR) M=$(PWD) clean

install:
	$(MAKE) -C $(KDIR) M=$(KDIR) modules_install
	depmod -a

load:
	sudo insmod minehub_core.ko

unload:
	sudo rmmod minehub_core

reload: unload load

test:
	dmesg | tail -20

.PHONY: all clean install load unload reload test
