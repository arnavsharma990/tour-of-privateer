// Command target is the local HTTP target for the Tour of Privateer lab.
//
// By default it sends the HSTS header and no Server header, so both demo
// plugin checks pass. Flip the flags to make them fail:
//
//	go run . -hsts=false
//	go run . -server="lab/1.0"
package main

import (
	"flag"
	"fmt"
	"log"
	"net/http"
)

func main() {
	addr := flag.String("addr", "127.0.0.1:8080", "listen address")
	hsts := flag.Bool("hsts", true, "send Strict-Transport-Security")
	server := flag.String("server", "", "send a Server header with this value")
	flag.Parse()

	http.HandleFunc("/", func(writer http.ResponseWriter, request *http.Request) {
		if *hsts {
			writer.Header().Set("Strict-Transport-Security", "max-age=31536000")
		}
		if *server != "" {
			writer.Header().Set("Server", *server)
		}
		writer.Header().Set("Content-Type", "text/plain; charset=utf-8")
		fmt.Fprintf(writer, "Tour of Privateer lab target\npath: %s\n", request.URL.Path)
	})

	log.Printf("target listening on http://%s (hsts=%v server=%q)", *addr, *hsts, *server)
	log.Fatal(http.ListenAndServe(*addr, nil))
}
