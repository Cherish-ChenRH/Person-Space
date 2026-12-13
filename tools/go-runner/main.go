//go:build js && wasm

// The note runner is instantiated once per run inside a disposable Web Worker.
package main

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"github.com/traefik/yaegi/interp"
	"go/parser"
	"go/token"
	"io/fs"
	"reflect"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"sync"
	"syscall/js"
	"unicode/utf8"
)

type emptyFS struct{}

func (emptyFS) Open(string) (fs.File, error) { return nil, fs.ErrNotExist }

type output struct{ bytes.Buffer }

func (b *output) Write(p []byte) (int, error) {
	if b.Len()+len(p) > 16384 {
		return 0, errors.New("输出太长")
	}
	return b.Buffer.Write(p)
}

func run(src string) (string, error) {
	if len(src) > 20000 {
		return "", errors.New("练习代码请控制在 20 KB 内")
	}
	file, err := parser.ParseFile(token.NewFileSet(), "main.go", src, 0)
	if err != nil {
		return "", err
	}
	if file.Name.Name != "main" {
		return "", errors.New("请从 package main 开始")
	}
	v := reflect.ValueOf
	packages := interp.Exports{
		"fmt/fmt":           {"Print": v(fmt.Print), "Println": v(fmt.Println), "Printf": v(fmt.Printf), "Sprint": v(fmt.Sprint), "Sprintln": v(fmt.Sprintln), "Sprintf": v(fmt.Sprintf), "Errorf": v(fmt.Errorf)},
		"strings/strings":   {"Fields": v(strings.Fields), "Split": v(strings.Split), "Contains": v(strings.Contains), "Join": v(strings.Join), "ToLower": v(strings.ToLower), "ToUpper": v(strings.ToUpper), "TrimSpace": v(strings.TrimSpace), "HasPrefix": v(strings.HasPrefix), "ReplaceAll": v(strings.ReplaceAll)},
		"sort/sort":         {"Ints": v(sort.Ints), "Strings": v(sort.Strings), "SearchInts": v(sort.SearchInts), "Search": v(sort.Search)},
		"errors/errors":     {"New": v(errors.New), "Is": v(errors.Is), "Unwrap": v(errors.Unwrap)},
		"strconv/strconv":   {"Itoa": v(strconv.Itoa), "Atoi": v(strconv.Atoi), "ParseInt": v(strconv.ParseInt)},
		"unicode/utf8/utf8": {"RuneCountInString": v(utf8.RuneCountInString), "ValidString": v(utf8.ValidString)},
		"sync/sync":         {"WaitGroup": v((*sync.WaitGroup)(nil)), "Mutex": v((*sync.Mutex)(nil)), "RWMutex": v((*sync.RWMutex)(nil)), "Map": v((*sync.Map)(nil))},
		"context/context":   {"WithCancel": v(context.WithCancel), "Background": v(context.Background), "Canceled": v(context.Canceled)},
		"runtime/runtime":   {"GOMAXPROCS": v(runtime.GOMAXPROCS), "Gosched": v(runtime.Gosched), "NumGoroutine": v(runtime.NumGoroutine)},
	}
	for _, spec := range file.Imports {
		path, err := strconv.Unquote(spec.Path.Value)
		if err != nil || packages[path+"/"+path[strings.LastIndex(path, "/")+1:]] == nil {
			return "", fmt.Errorf("本页不支持导入 %s，请在本地 Go 环境运行", path)
		}
	}
	var out output
	i := interp.New(interp.Options{Stdin: strings.NewReader(""), Stdout: &out, Stderr: &out, SourcecodeFilesystem: emptyFS{}})
	if err := i.Use(packages); err != nil {
		return "", err
	}
	_, err = i.Eval(src)
	return out.String(), err
}

func main() {
	defer func() {
		if r := recover(); r != nil {
			js.Global().Set("goIssue", fmt.Sprint(r))
		}
	}()
	result, err := run(js.Global().Get("goSource").String())
	js.Global().Set("goResult", result)
	if err != nil {
		js.Global().Set("goIssue", err.Error())
	}
}
