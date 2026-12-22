\ likeness.fth — Bray-Curtis likeness in permille, for THE WORD OF PTAH.
\ Runs on the house Forth VM (vm.c) compiled to Wasm.
\
\ likeness(a,b) = 1000                              when sum(a[i]+b[i]) == 0
\              = 1000 - floor(1000*sum|a[i]-b[i]| / sum(a[i]+b[i]))

variable A
variable B
variable NUM
variable DEN

: abs ( n -- |n| )
  dup 0< if negate then ;

: likeness ( a b -- n )
  B ! A !
  0 NUM !
  0 DEN !
  8 0 do
    A @ i cells + @
    B @ i cells + @
    over over - abs
    NUM @ + NUM !
    + DEN @ + DEN !
  loop
  DEN @ 0= if 1000 exit then
  1000 NUM @ 1000 * DEN @ / - ;
